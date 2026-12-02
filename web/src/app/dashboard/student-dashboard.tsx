import Link from "next/link";
import { Video01Icon } from "@hugeicons/core-free-icons";
import { db } from "@/lib/db";
import { requestNow } from "@/lib/time";
import type { CurrentUser } from "@/lib/auth";
import { BOOKING_STATUS, CANCEL_CUTOFF_HOURS, fieldLabel, PAYMENT_HOLD_MINUTES, scoreBand, type BookingStatus } from "@/lib/domain";
import { formatDate, formatDateTime, formatMoney, formatTime, tzShort } from "@/lib/format";
import { cancelBooking } from "@/app/actions/booking";
import { Icon } from "@/components/icon";
import { AnimatedNumber } from "@/components/animated-number";
import { SubmitButton } from "@/components/submit-button";
import { ReviewForm } from "./review-form";

export async function StudentDashboard({ user, justBooked }: { user: CurrentUser; justBooked: boolean }) {
  const now = requestNow();
  const [latest, bookings] = await Promise.all([
    db.resume.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 2 }),
    db.booking.findMany({
      where: { studentId: user.id, NOT: { status: "AWAITING_PAYMENT", createdAt: { lt: new Date(now - PAYMENT_HOLD_MINUTES * 60000) } } },
      orderBy: { startsAt: "asc" },
      include: { expert: { include: { user: { select: { name: true } } } }, review: true },
    }),
  ]);

  const upcoming = bookings.filter((b) => ["PENDING", "CONFIRMED", "AWAITING_PAYMENT"].includes(b.status) && b.startsAt.getTime() + b.durationMin * 60000 > now);
  const past = bookings.filter((b) => !upcoming.includes(b)).reverse();
  const next = upcoming.find((b) => b.status === "CONFIRMED");
  const toReview = past.filter((b) => b.status === "COMPLETED" && !b.review);
  const score = latest[0];
  const delta = latest[1] && score ? score.score - latest[1].score : null;
  const tz = user.timezone;
  const about = [user.college, user.gradYear && `class of ${user.gradYear}`, user.field && fieldLabel(user.field)].filter(Boolean).join(", ");

  return (
    <div className="grid gap-(--space-xl)">
      <header className="flex flex-wrap items-end justify-between gap-(--space-md)">
        <div>
          <h1 className="text-(length:--text-display-s)">Hi {user.name.split(" ")[0]}</h1>
          {about && <p className="text-muted">{about}</p>}
        </div>
        <div className="flex flex-wrap gap-(--space-xs)">
          <Link href="/resume" className="btn">Score a resume</Link>
          <Link href="/experts" className="btn btn-primary">Book a session</Link>
        </div>
      </header>

      {justBooked && (
        <p role="status" className="alert alert-ok">Payment received (test mode). The expert has been asked to accept your session.</p>
      )}

      <div className="grid gap-(--gap-columns) md:grid-cols-3">
        <section className="card card-lime grid content-between gap-(--space-lg)" aria-label="Latest resume score">
          <p className="font-semibold">Latest resume score</p>
          {score ? (
            <>
              <div>
                <AnimatedNumber value={score.score} className="figure-num" />
                <p className="mt-(--space-2xs) text-sm">
                  {scoreBand(score.score).label}
                  {delta !== null && delta !== 0 && <span className="num">, {delta > 0 ? `up ${delta}` : `down ${-delta}`} since the last version</span>}
                </p>
              </div>
              <Link href={`/resume/${score.id}`} className="btn btn-sm w-fit">Open the report</Link>
            </>
          ) : (
            <>
              <p className="text-sm">No report yet. Your first check takes under a minute.</p>
              <Link href="/resume" className="btn btn-sm w-fit">Score my resume</Link>
            </>
          )}
        </section>

        <section className="card card-lav grid content-between gap-(--space-lg)" aria-label="Upcoming sessions">
          <p className="font-semibold">Upcoming sessions</p>
          <div>
            <AnimatedNumber value={upcoming.length} className="figure-num" />
            <p className="mt-(--space-2xs) text-sm">{upcoming.filter((b) => b.status === "PENDING").length} waiting for the expert to accept</p>
          </div>
          <Link href="/experts" className="btn btn-sm w-fit">Find an expert</Link>
        </section>

        {next ? (
          <section className="card ticket" aria-label="Your next session">
            <div className="ticket-top">
              <time className="font-semibold" dateTime={next.startsAt.toISOString()}>{formatDate(next.startsAt, tz)}</time>
              <span className="badge badge-CONFIRMED">Confirmed</span>
            </div>
            <div className="ticket-body">
              <p className="figure-num">{formatTime(next.startsAt, tz)}</p>
              <p className="text-sm text-muted">{tzShort(tz)}, {next.durationMin} minutes with {next.expert.user.name}</p>
              {next.meetingUrl && (
                <a href={next.meetingUrl} className="btn btn-accent btn-sm mt-(--space-xs) w-fit" target="_blank" rel="noopener noreferrer">
                  <Icon icon={Video01Icon} />
                  Join video call
                </a>
              )}
            </div>
          </section>
        ) : (
          <section className="card card-alt grid content-center gap-(--space-sm)" aria-label="Your next session">
            <p className="font-semibold">No confirmed session yet</p>
            <p className="text-sm text-muted">Confirmed sessions show up here with the video link.</p>
          </section>
        )}
      </div>

      {toReview.length > 0 && (
        <section className="card stack" aria-labelledby="review-head">
          <h2 id="review-head" className="text-(length:--text-xl)">How did it go?</h2>
          {toReview.map((b) => (
            <ReviewForm key={b.id} bookingId={b.id} expertName={b.expert.user.name} when={formatDate(b.startsAt, tz)} />
          ))}
        </section>
      )}

      <section className="stack" aria-labelledby="sessions-head">
        <h2 id="sessions-head" className="text-(length:--text-xl)">Your sessions</h2>
        {bookings.length === 0 ? (
          <div className="well stack max-w-xl">
            <p className="font-semibold">No sessions booked</p>
            <p className="text-sm text-muted">A mock interview with someone who hires in your field is the fastest way to find gaps before the real thing.</p>
            <Link href="/experts" className="btn w-fit">Browse experts</Link>
          </div>
        ) : (
          <div className="card overflow-x-auto p-(--space-md)">
            <table className="table min-w-[40rem]">
              <thead>
                <tr>
                  <th scope="col">Expert</th>
                  <th scope="col">When ({tzShort(tz)})</th>
                  <th scope="col">Price</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {[...upcoming, ...past].map((b) => {
                  const cancellable = ["PENDING", "CONFIRMED"].includes(b.status) && b.startsAt.getTime() - now > CANCEL_CUTOFF_HOURS * 3600000;
                  return (
                    <tr key={b.id}>
                      <td>
                        <Link href={`/experts/${b.expertId}`} className="font-semibold text-ink">{b.expert.user.name}</Link>
                        <div className="text-xs text-muted">{b.topic}</div>
                        {b.status === "DECLINED" && b.declineReason && <div className="text-xs text-muted">Reason: {b.declineReason}</div>}
                      </td>
                      <td className="num">{formatDateTime(b.startsAt, tz)}</td>
                      <td className="num">{formatMoney(b.price + b.platformFee, b.currency)}</td>
                      <td>
                        <span className={`badge badge-${b.status}`}>{BOOKING_STATUS[b.status as BookingStatus] ?? b.status}</span>
                        {b.status === "DECLINED" && <div className="text-xs text-muted">Refunded (test)</div>}
                      </td>
                      <td className="text-right">
                        {b.status === "AWAITING_PAYMENT" && <Link href={`/bookings/${b.id}/pay`} className="btn btn-sm">Pay</Link>}
                        {cancellable && (
                          <form action={cancelBooking}>
                            <input type="hidden" name="id" value={b.id} />
                            <SubmitButton className="btn btn-quiet btn-sm" pendingLabel="Cancelling…">Cancel</SubmitButton>
                          </form>
                        )}
                        {b.status === "CONFIRMED" && b.meetingUrl && !cancellable && b.startsAt.getTime() + b.durationMin * 60000 > now && (
                          <a href={b.meetingUrl} className="btn btn-sm" target="_blank" rel="noopener noreferrer">Join</a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted">You can cancel up to {CANCEL_CUTOFF_HOURS} hours before a session.</p>
      </section>
    </div>
  );
}
