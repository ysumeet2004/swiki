import Link from "next/link";
import { db } from "@/lib/db";
import { requestNow } from "@/lib/time";
import type { CurrentUser } from "@/lib/auth";
import { BOOKING_STATUS, CANCEL_CUTOFF_HOURS, PAYMENT_HOLD_MINUTES, type BookingStatus } from "@/lib/domain";
import { formatDate, formatDateTime, formatMoney, tzShort } from "@/lib/format";
import { cancelBooking } from "@/app/actions/booking";
import { SubmitButton } from "@/components/submit-button";
import { EmptyState } from "@/components/app-page";
import { ReviewForm } from "@/app/dashboard/review-form";

/** A student's bookings, minus payment holds that lapsed without being paid. */
export function studentBookings(userId: string) {
  return db.booking.findMany({
    where: { studentId: userId, NOT: { status: "AWAITING_PAYMENT", createdAt: { lt: new Date(requestNow() - PAYMENT_HOLD_MINUTES * 60000) } } },
    orderBy: { startsAt: "asc" },
    include: { expert: { include: { user: { select: { name: true } } } }, review: true },
  });
}

export async function StudentSessions({ user }: { user: CurrentUser }) {
  const now = requestNow();
  const bookings = await studentBookings(user.id);
  const tz = user.timezone;
  const upcoming = bookings.filter((b) => ["PENDING", "CONFIRMED", "AWAITING_PAYMENT"].includes(b.status) && b.startsAt.getTime() + b.durationMin * 60000 > now);
  const past = bookings.filter((b) => !upcoming.includes(b)).reverse();
  const toReview = past.filter((b) => b.status === "COMPLETED" && !b.review);

  if (bookings.length === 0) {
    return (
      <EmptyState title="No sessions booked">
        <p className="text-sm text-muted">A mock interview with someone who hires in your field is the fastest way to find gaps before the real thing.</p>
        <Link href="/experts" className="btn w-fit">Find an expert</Link>
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-(--space-xl)">
      {toReview.length > 0 && (
        <section className="card stack" aria-labelledby="review-head">
          <h2 id="review-head" className="text-(length:--text-xl)">How did it go?</h2>
          {toReview.map((b) => (
            <ReviewForm key={b.id} bookingId={b.id} expertName={b.expert.user.name} when={formatDate(b.startsAt, tz)} />
          ))}
        </section>
      )}

      <SessionTable title="Upcoming" rows={upcoming} now={now} tz={tz} empty="Nothing coming up. Book a session to practise before your next interview." />
      <SessionTable title="Past" rows={past} now={now} tz={tz} empty="Finished, declined and cancelled sessions will be listed here." />
      <p className="text-xs text-muted">You can cancel up to {CANCEL_CUTOFF_HOURS} hours before a session.</p>
    </div>
  );
}

type Row = Awaited<ReturnType<typeof studentBookings>>[number];

function SessionTable({ title, rows, now, tz, empty }: { title: string; rows: Row[]; now: number; tz: string; empty: string }) {
  const id = `sess-${title.toLowerCase()}`;
  return (
    <section className="stack" aria-labelledby={id}>
      <h2 id={id} className="text-(length:--text-xl)">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <div className="card overflow-x-auto p-(--space-md)">
          <table className="table min-w-[40rem]">
            <thead>
              <tr>
                <th scope="col">Expert</th>
                <th scope="col">When ({tzShort(tz)})</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const cancellable = ["PENDING", "CONFIRMED"].includes(b.status) && b.startsAt.getTime() - now > CANCEL_CUTOFF_HOURS * 3600000;
                const live = b.status === "CONFIRMED" && b.meetingUrl && b.startsAt.getTime() + b.durationMin * 60000 > now;
                return (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/experts/${b.expertId}`} className="font-semibold text-ink">{b.expert.user.name}</Link>
                      <div className="text-xs text-muted">{b.topic}</div>
                      {b.status === "DECLINED" && b.declineReason && <div className="text-xs text-muted">Reason: {b.declineReason}</div>}
                    </td>
                    <td className="num">{formatDateTime(b.startsAt, tz)}<div className="text-xs text-muted">{b.durationMin} minutes, {formatMoney(b.price + b.platformFee, b.currency)}</div></td>
                    <td><span className={`badge badge-${b.status}`}>{BOOKING_STATUS[b.status as BookingStatus] ?? b.status}</span></td>
                    <td>
                      <div className="flex flex-wrap justify-end gap-(--space-xs)">
                        {b.status === "AWAITING_PAYMENT" && <Link href={`/bookings/${b.id}/pay`} className="btn btn-sm">Pay</Link>}
                        {live && <a href={b.meetingUrl!} className="btn btn-sm" target="_blank" rel="noopener noreferrer">Join</a>}
                        {cancellable && (
                          <form action={cancelBooking}>
                            <input type="hidden" name="id" value={b.id} />
                            <SubmitButton className="btn btn-quiet btn-sm" pendingLabel="Cancelling…">Cancel</SubmitButton>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
