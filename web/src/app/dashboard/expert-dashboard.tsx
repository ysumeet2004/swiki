import Link from "next/link";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth";
import { BOOKING_STATUS, type BookingStatus } from "@/lib/domain";
import { formatDateTime, formatMoney, tzShort } from "@/lib/format";
import { zonedParts, zonedToUtc, requestNow } from "@/lib/time";
import { acceptBooking, completeBooking } from "@/app/actions/expert";
import { AnimatedNumber } from "@/components/animated-number";
import { SubmitButton } from "@/components/submit-button";
import { DeclineForm } from "./decline-form";
import { AvailabilityForm } from "./availability-form";
import { ProfileForm } from "./profile-form";

export async function ExpertDashboard({ user }: { user: CurrentUser }) {
  const profile = await db.expertProfile.findUnique({
    where: { userId: user.id },
    include: {
      availability: true,
      bookings: {
        where: { status: { in: ["PENDING", "CONFIRMED", "COMPLETED", "DECLINED", "CANCELLED"] } },
        orderBy: { startsAt: "asc" },
        include: { student: { select: { name: true, college: true } }, review: true },
      },
    },
  });
  if (!profile) return <p className="alert">Your expert profile is missing. Contact support.</p>;

  const tz = profile.timezone;
  const now = requestNow();
  const requests = profile.bookings.filter((b) => b.status === "PENDING" && b.startsAt.getTime() > now);
  const confirmed = profile.bookings.filter((b) => b.status === "CONFIRMED");
  const upcoming = confirmed.filter((b) => b.startsAt.getTime() + b.durationMin * 60000 > now);
  const toClose = confirmed.filter((b) => b.startsAt.getTime() + b.durationMin * 60000 <= now);
  const p = zonedParts(new Date(), tz);
  const monthStart = zonedToUtc(p.y, p.m, 1, 0, tz);
  const earned = profile.bookings.filter((b) => b.status === "COMPLETED" && b.startsAt >= monthStart).reduce((sum, b) => sum + b.price, 0);
  const history = profile.bookings.filter((b) => ["COMPLETED", "DECLINED", "CANCELLED"].includes(b.status)).reverse().slice(0, 8);

  return (
    <div className="grid gap-(--space-xl)">
      <header className="flex flex-wrap items-end justify-between gap-(--space-md)">
        <div>
          <h1 className="text-(length:--text-display-s)">Hi {user.name.split(" ")[0]}</h1>
          <p className="text-muted">{profile.title}, {profile.company}</p>
        </div>
        {profile.status === "APPROVED" && <Link href={`/experts/${profile.id}`} className="btn">View public profile</Link>}
      </header>

      {profile.status === "PENDING" && (
        <p role="status" className="alert alert-info">Your application is being reviewed. Students can book you once it is approved. Meanwhile, set your hours below.</p>
      )}
      {profile.status === "REJECTED" && (
        <p role="status" className="alert">Your application was not approved this time. Reply to our email if you would like us to look again.</p>
      )}

      <div className="grid gap-(--gap-columns) md:grid-cols-3">
        <section className="card card-lime grid gap-(--space-md)" aria-label="Requests waiting">
          <p className="font-semibold">Requests waiting</p>
          <AnimatedNumber value={requests.length} className="figure-num" />
          <p className="text-sm">Accept or decline each one below.</p>
        </section>
        <section className="card card-lav grid gap-(--space-md)" aria-label="Confirmed sessions ahead">
          <p className="font-semibold">Confirmed ahead</p>
          <AnimatedNumber value={upcoming.length} className="figure-num" />
          <p className="text-sm">Next: {upcoming[0] ? `${formatDateTime(upcoming[0].startsAt, tz)} ${tzShort(tz)}` : "nothing booked"}</p>
        </section>
        <section className="card card-ink grid gap-(--space-md)" aria-label="Earned this month">
          <p className="font-semibold">Earned this month</p>
          <p className="figure-num">{formatMoney(earned, profile.currency)}</p>
          <p className="muted text-sm">From completed sessions, before payout</p>
        </section>
      </div>

      <section className="card stack" aria-labelledby="req-head">
        <h2 id="req-head" className="text-(length:--text-xl)">Session requests</h2>
        {requests.length === 0 ? (
          <p className="text-sm text-muted">No requests waiting. New bookings show up here for you to accept.</p>
        ) : (
          <ul className="grid">
            {requests.map((b) => (
              <li key={b.id} className="grid gap-(--space-sm) border-t border-dashed border-rule py-(--space-md) first:border-t-0 first:pt-0 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                <div>
                  <p className="font-semibold">{b.student.name}: {b.topic}</p>
                  <p className="text-sm text-muted">
                    <span className="num">{formatDateTime(b.startsAt, tz)} {tzShort(tz)}</span>, {b.durationMin} minutes{b.student.college ? `, ${b.student.college}` : ""}
                  </p>
                  {b.notes && <p className="mt-(--space-2xs) text-sm">Note: {b.notes}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-(--space-xs)">
                  <form action={acceptBooking}>
                    <input type="hidden" name="id" value={b.id} />
                    <SubmitButton className="btn btn-primary btn-sm" pendingLabel="Accepting…">Accept</SubmitButton>
                  </form>
                  <DeclineForm bookingId={b.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toClose.length > 0 && (
        <section className="card card-alt stack" aria-labelledby="close-head">
          <h2 id="close-head" className="text-(length:--text-xl)">Mark finished sessions as done</h2>
          <ul className="grid gap-(--space-sm)">
            {toClose.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-(--space-sm)">
                <p>{b.student.name}, <span className="num">{formatDateTime(b.startsAt, tz)}</span></p>
                <form action={completeBooking}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className="btn btn-sm" pendingLabel="Saving…">Mark as done</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-(--space-xl) lg:grid-cols-2 lg:items-start">
        <section className="card stack" aria-labelledby="up-head">
          <h2 id="up-head" className="text-(length:--text-xl)">Confirmed sessions</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">Sessions you accept appear here with their video link.</p>
          ) : (
            <ul className="grid gap-(--space-sm)">
              {upcoming.map((b) => (
                <li key={b.id} className="well flex flex-wrap items-center justify-between gap-(--space-sm)">
                  <div>
                    <p className="font-semibold">{b.student.name}</p>
                    <p className="text-sm text-muted"><span className="num">{formatDateTime(b.startsAt, tz)}</span>, {b.topic}</p>
                  </div>
                  {b.meetingUrl && <a href={b.meetingUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">Video link</a>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card stack" aria-labelledby="hist-head">
          <h2 id="hist-head" className="text-(length:--text-xl)">Recent history</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted">Finished, declined and cancelled sessions will be listed here.</p>
          ) : (
            <table className="table">
              <thead><tr><th scope="col">Student</th><th scope="col">Status</th><th scope="col" className="text-right">Rating</th></tr></thead>
              <tbody>
                {history.map((b) => (
                  <tr key={b.id}>
                    <td>{b.student.name}<div className="text-xs text-muted num">{formatDateTime(b.startsAt, tz)}</div></td>
                    <td><span className={`badge badge-${b.status}`}>{BOOKING_STATUS[b.status as BookingStatus]}</span></td>
                    <td className="text-right num">{b.review ? `${b.review.rating} of 5` : "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <div className="grid gap-(--space-xl) lg:grid-cols-2 lg:items-start">
        <AvailabilityForm windows={profile.availability} durationMin={profile.durationMin} tzLabel={tzShort(tz)} />
        <ProfileForm
          profile={{
            title: profile.title, company: profile.company, bio: profile.bio, skills: profile.skills,
            fields: profile.fields.split(","), price: String(profile.price / 100), durationMin: String(profile.durationMin), currency: profile.currency,
          }}
        />
      </div>
    </div>
  );
}
