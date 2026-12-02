import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requestNow } from "@/lib/time";
import { requireUser } from "@/lib/auth";
import { PAYMENT_HOLD_MINUTES } from "@/lib/domain";
import { formatDateTime, formatMoney, tzShort } from "@/lib/format";
import { payBooking, cancelBooking } from "@/app/actions/booking";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Pay for your session" };

export default function PayPage(props: PageProps<"/bookings/[id]/pay">) {
  return (
    <div className="page max-w-2xl py-(--space-2xl)">
      <Suspense fallback={<div className="card stack"><div className="skeleton w-1/2" /><div className="skeleton w-3/4" /></div>}>
        <Checkout params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Checkout({ params, searchParams }: { params: PageProps<"/bookings/[id]/pay">["params"]; searchParams: PageProps<"/bookings/[id]/pay">["searchParams"] }) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser(["STUDENT"], `/bookings/${id}/pay`);
  const booking = await db.booking.findFirst({
    where: { id, studentId: user.id },
    include: { expert: { include: { user: { select: { name: true } } } } },
  });
  if (!booking) notFound();

  const expired = sp.expired === "1" || (booking.status === "AWAITING_PAYMENT" && requestNow() - booking.createdAt.getTime() > PAYMENT_HOLD_MINUTES * 60000);
  if (booking.status !== "AWAITING_PAYMENT" || expired) {
    const released = booking.status === "CANCELLED" || booking.status === "DECLINED" || expired;
    const [title, body] = expired || booking.declineReason === "Payment window expired"
      ? ["This hold has expired", "We held the slot for 15 minutes. Pick a time again to book."]
      : booking.status === "CANCELLED"
        ? ["This booking was cancelled", "Nothing was charged for it. Pick a new time whenever you are ready."]
        : booking.status === "DECLINED"
          ? ["The expert declined this session", "Your payment was refunded (test mode). Try another time or another expert."]
          : ["This booking is already paid", "You can follow its status on your dashboard."];
    return (
      <div className="card stack">
        <h1 className="text-(length:--text-xl)">{title}</h1>
        <p className="text-muted">{body}</p>
        <Link href={released ? `/experts/${booking.expertId}` : "/dashboard"} className="btn btn-primary w-fit">
          {released ? "Pick another time" : "Go to dashboard"}
        </Link>
      </div>
    );
  }

  const holdUntil = new Date(booking.createdAt.getTime() + PAYMENT_HOLD_MINUTES * 60000);
  return (
    <div className="grid gap-(--space-lg)">
      <h1 className="text-(length:--text-display-s)">Confirm and pay</h1>
      <div className="card stack">
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-(--space-lg) gap-y-(--space-sm)">
          <dt className="text-muted">Expert</dt><dd className="m-0 text-right font-semibold">{booking.expert.user.name}</dd>
          <dt className="text-muted">When</dt>
          <dd className="m-0 text-right font-semibold num">{formatDateTime(booking.startsAt, user.timezone)} {tzShort(user.timezone)}</dd>
          <dt className="text-muted">Length</dt><dd className="m-0 text-right num">{booking.durationMin} minutes</dd>
          <dt className="text-muted">Topic</dt><dd className="m-0 text-right">{booking.topic}</dd>
        </dl>
        <hr className="rule" />
        <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-y-(--space-2xs)">
          <dt>Session</dt><dd className="m-0 text-right num">{formatMoney(booking.price, booking.currency)}</dd>
          <dt>Platform fee</dt><dd className="m-0 text-right num">{formatMoney(booking.platformFee, booking.currency)}</dd>
          <dt className="text-lg font-semibold">Total</dt>
          <dd className="m-0 text-right text-lg font-semibold num">{formatMoney(booking.price + booking.platformFee, booking.currency)}</dd>
        </dl>
      </div>

      <p className="alert alert-info">
        Test mode: no card is charged and no money moves. Real payments need a payment provider such as Razorpay or Stripe connected first.
      </p>

      <div className="flex flex-wrap items-center gap-(--space-sm)">
        <form action={payBooking}>
          <input type="hidden" name="id" value={booking.id} />
          <SubmitButton pendingLabel="Paying…">Pay {formatMoney(booking.price + booking.platformFee, booking.currency)} (test)</SubmitButton>
        </form>
        <form action={cancelBooking}>
          <input type="hidden" name="id" value={booking.id} />
          <SubmitButton className="btn btn-quiet" pendingLabel="Releasing…">Release this slot</SubmitButton>
        </form>
      </div>
      <p className="text-sm text-muted">
        Slot held until <time dateTime={holdUntil.toISOString()}>{formatDateTime(holdUntil, user.timezone)}</time>.
      </p>
    </div>
  );
}
