"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { FIELD_SLUGS } from "@/lib/domain";
import { hhmmToMinutes } from "@/lib/time";

export type ExpertState = { error?: string; ok?: string } | undefined;

async function myProfile() {
  const user = await requireUser(["EXPERT"]);
  const profile = await db.expertProfile.findUnique({ where: { userId: user.id } });
  if (!profile) throw new Error("Expert profile missing");
  return profile;
}

async function myBooking(id: string) {
  const profile = await myProfile();
  const booking = await db.booking.findFirst({ where: { id, expertId: profile.id } });
  return { profile, booking };
}

export async function acceptBooking(formData: FormData) {
  const { booking } = await myBooking(String(formData.get("id") ?? ""));
  if (!booking || booking.status !== "PENDING") return;
  // Conditional on PENDING and a future start, so a student's cancel or the no-reply expiry is never overwritten.
  await db.booking.updateMany({
    where: { id: booking.id, status: "PENDING", startsAt: { gt: new Date() } },
    data: { status: "CONFIRMED", meetingUrl: `https://meet.jit.si/swiki-${booking.id}` },
  });
  revalidatePath("/", "layout"); // Booking state shows on the dashboard, sessions, earnings and payments pages.
}

export async function declineBooking(formData: FormData) {
  const { booking } = await myBooking(String(formData.get("id") ?? ""));
  if (!booking || booking.status !== "PENDING") return;
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  await db.booking.updateMany({
    where: { id: booking.id, status: "PENDING" },
    data: { status: "DECLINED", declineReason: reason || null },
  });
  revalidatePath("/", "layout");
}

export async function completeBooking(formData: FormData) {
  const { booking } = await myBooking(String(formData.get("id") ?? ""));
  if (!booking || booking.status !== "CONFIRMED") return;
  if (booking.startsAt.getTime() + booking.durationMin * 60000 > Date.now()) return;
  await db.booking.updateMany({ where: { id: booking.id, status: "CONFIRMED" }, data: { status: "COMPLETED" } });
  revalidatePath("/", "layout");
}

export async function saveAvailability(_prev: ExpertState, formData: FormData): Promise<ExpertState> {
  const profile = await myProfile();
  const windows: { weekday: number; startMin: number; endMin: number }[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    if (formData.get(`on-${weekday}`) !== "on") continue;
    const start = hhmmToMinutes(String(formData.get(`start-${weekday}`) ?? ""));
    const end = hhmmToMinutes(String(formData.get(`end-${weekday}`) ?? ""));
    if (start === null || end === null) return { error: "Enter times as HH:MM." };
    if (end - start < profile.durationMin) return { error: `Each open day needs at least ${profile.durationMin} minutes between start and end.` };
    windows.push({ weekday, startMin: start, endMin: end });
  }
  await db.$transaction([
    db.availability.deleteMany({ where: { expertId: profile.id } }),
    db.availability.createMany({ data: windows.map((w) => ({ ...w, expertId: profile.id })) }),
  ]);
  revalidatePath("/", "layout");
  return { ok: windows.length ? "Availability saved." : "Availability cleared. Students cannot book you until you open a day." };
}

const profileSchema = z.object({
  title: z.string().trim().min(2).max(80),
  company: z.string().trim().min(2).max(80),
  bio: z.string().trim().min(40, "Write at least 40 characters.").max(800),
  skills: z.string().trim().max(300),
  fields: z.array(z.enum(FIELD_SLUGS)).min(1, "Pick at least one field.").max(3),
  price: z.coerce.number().int().min(1).max(100000),
  durationMin: z.coerce.number().refine((v) => [30, 45, 60].includes(v)),
});

export async function saveProfile(_prev: ExpertState, formData: FormData): Promise<ExpertState> {
  const profile = await myProfile();
  const parsed = profileSchema.safeParse({ ...Object.fromEntries(formData), fields: formData.getAll("fields").map(String) });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  const d = parsed.data;
  if (d.durationMin !== profile.durationMin) {
    const windows = await db.availability.findMany({ where: { expertId: profile.id } });
    const short = windows.filter((w) => w.endMin - w.startMin < d.durationMin);
    if (short.length) {
      return { error: `${short.length === 1 ? "One of your open days is" : `${short.length} of your open days are`} shorter than ${d.durationMin} minutes. Widen your weekly hours first, or keep the current length.` };
    }
  }
  await db.expertProfile.update({
    where: { id: profile.id },
    data: { ...d, fields: d.fields.join(","), price: d.price * 100 },
  });
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}

export async function reviewExpertApplication(formData: FormData) {
  await requireUser(["ADMIN"]);
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "approve" ? "APPROVED" : "REJECTED";
  await db.expertProfile.updateMany({ where: { id, status: "PENDING" }, data: { status: decision } });
  revalidatePath("/", "layout");
}
