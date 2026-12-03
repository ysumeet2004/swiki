"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CANCEL_CUTOFF_HOURS, PAYMENT_HOLD_MINUTES, platformFee } from "@/lib/domain";
import { blockingWhere, isSlotOpen } from "@/lib/slots";

export type BookState = { error?: string } | undefined;

const bookSchema = z.object({
  expertId: z.string().min(1),
  startsAt: z.coerce.date(),
  topic: z.string().trim().min(3, "Say what you want to practise.").max(120),
  notes: z.string().trim().max(600).optional(),
});

export async function createBooking(_prev: BookState, formData: FormData): Promise<BookState> {
  const expertId = String(formData.get("expertId") ?? "");
  const user = await requireUser(["STUDENT"], `/experts/${expertId}`);
  const parsed = bookSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const { startsAt, topic, notes } = parsed.data;

  const expert = await db.expertProfile.findFirst({ where: { id: expertId, status: "APPROVED" } });
  if (!expert) return { error: "This expert is not taking bookings right now." };

  if (!(await isSlotOpen(expertId, startsAt))) {
    return { error: "That time is no longer available. Pick another slot." };
  }

  const end = new Date(startsAt.getTime() + expert.durationMin * 60000);
  const booking = await db.$transaction(async (tx) => {
    // Re-check inside the transaction: SQLite serialises writers, so two students cannot both pass this check.
    const nearby = await tx.booking.findMany({
      where: { expertId, startsAt: { lt: end, gt: new Date(startsAt.getTime() - 4 * 3600000) }, ...blockingWhere() },
      select: { startsAt: true, durationMin: true },
    });
    const clash = nearby.some((b) => b.startsAt.getTime() + b.durationMin * 60000 > startsAt.getTime());
    if (clash) return null;
    return tx.booking.create({
      data: {
        studentId: user.id,
        expertId,
        startsAt,
        durationMin: expert.durationMin,
        topic,
        notes: notes || null,
        price: expert.price,
        platformFee: platformFee(expert.price),
        currency: expert.currency,
        status: "AWAITING_PAYMENT",
      },
    });
  });

  if (!booking) return { error: "Someone just took that time. Pick another slot." };
  redirect(`/bookings/${booking.id}/pay`);
}

/**
 * Test-mode payment. Replace the body with a Razorpay or Stripe order plus a verified webhook before taking real money.
 */
export async function payBooking(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const id = String(formData.get("id") ?? "");
  const booking = await db.booking.findFirst({ where: { id, studentId: user.id } });
  if (!booking) redirect("/dashboard");
  if (booking.status !== "AWAITING_PAYMENT") redirect(`/dashboard`);
  // The hold check lives in the write itself, so a payment can never land after another student re-booked the slot.
  const holdStart = new Date(Date.now() - PAYMENT_HOLD_MINUTES * 60000);
  const paid = await db.booking.updateMany({
    where: { id, studentId: user.id, status: "AWAITING_PAYMENT", createdAt: { gt: holdStart } },
    data: { status: "PENDING", paymentRef: `TEST-${randomBytes(6).toString("hex").toUpperCase()}` },
  });
  if (paid.count === 0) {
    await db.booking.updateMany({
      where: { id, status: "AWAITING_PAYMENT" },
      data: { status: "CANCELLED", declineReason: "Payment window expired" },
    });
    redirect(`/bookings/${id}/pay?expired=1`);
  }
  redirect("/dashboard?booked=1");
}

export async function cancelBooking(formData: FormData) {
  const user = await requireUser(["STUDENT"]);
  const id = String(formData.get("id") ?? "");
  const booking = await db.booking.findFirst({ where: { id, studentId: user.id } });
  if (!booking) return;
  const releasingHold = booking.status === "AWAITING_PAYMENT";
  const canCancel =
    releasingHold ||
    (["PENDING", "CONFIRMED"].includes(booking.status) && booking.startsAt.getTime() - Date.now() > CANCEL_CUTOFF_HOURS * 3600000);
  if (!canCancel) return;
  // Only cancel if the status has not moved since we read it (an expert may be accepting at the same moment).
  await db.booking.updateMany({ where: { id, status: booking.status }, data: { status: "CANCELLED" } });
  revalidatePath("/", "layout");
  if (releasingHold) redirect(`/experts/${booking.expertId}`);
}

const reviewSchema = z.object({
  id: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Write at least 10 characters.").max(600),
});

export async function reviewBooking(_prev: BookState, formData: FormData): Promise<BookState> {
  const user = await requireUser(["STUDENT"]);
  const parsed = reviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { id, rating, comment } = parsed.data;
  const booking = await db.booking.findFirst({ where: { id, studentId: user.id, status: "COMPLETED" }, include: { review: true } });
  if (!booking || booking.review) return { error: "This session cannot be reviewed." };

  const created = await db.$transaction(async (tx) => {
    // bookingId is unique: a double submit finds the review already there instead of throwing.
    if (await tx.review.findUnique({ where: { bookingId: id } })) return false;
    await tx.review.create({ data: { bookingId: id, rating, comment } });
    const agg = await tx.review.aggregate({ where: { booking: { expertId: booking.expertId } }, _avg: { rating: true }, _count: true });
    await tx.expertProfile.update({
      where: { id: booking.expertId },
      data: { ratingAvg: agg._avg.rating ?? 0, ratingCount: agg._count },
    });
    return true;
  });
  if (!created) return { error: "You have already reviewed this session." };
  revalidatePath("/", "layout");
  return undefined;
}
