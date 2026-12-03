import Link from "next/link";
import { Video01Icon } from "@hugeicons/core-free-icons";
import { db } from "@/lib/db";
import { requestNow } from "@/lib/time";
import type { CurrentUser } from "@/lib/auth";
import { fieldLabel, scoreBand } from "@/lib/domain";
import { formatDate, formatTime, tzShort } from "@/lib/format";
import { Icon } from "@/components/icon";
import { AnimatedNumber } from "@/components/animated-number";
import { studentBookings } from "@/app/sessions/student-sessions";

export async function StudentDashboard({ user, justBooked }: { user: CurrentUser; justBooked: boolean }) {
  const now = requestNow();
  const [latest, bookings] = await Promise.all([
    db.resume.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 2 }),
    studentBookings(user.id),
  ]);

  const upcoming = bookings.filter((b) => ["PENDING", "CONFIRMED", "AWAITING_PAYMENT"].includes(b.status) && b.startsAt.getTime() + b.durationMin * 60000 > now);
  const next = upcoming.find((b) => b.status === "CONFIRMED");
  const unpaid = upcoming.filter((b) => b.status === "AWAITING_PAYMENT").length;
  const toReview = bookings.filter((b) => b.status === "COMPLETED" && !b.review).length;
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
          <Link href="/resume" className="btn">Scan a resume</Link>
          <Link href="/experts" className="btn btn-primary">Book a session</Link>
        </div>
      </header>

      {justBooked && (
        <p role="status" className="alert alert-ok">Payment received (test mode). The expert has been asked to accept your session.</p>
      )}
      {unpaid > 0 && (
        <p role="status" className="alert alert-info">
          {unpaid === 1 ? "One booking is" : `${unpaid} bookings are`} held for you but not paid yet.{" "}
          <Link href="/sessions" className="text-link">Finish paying</Link>
        </p>
      )}
      {toReview > 0 && (
        <p role="status" className="alert alert-info">
          {toReview === 1 ? "One finished session is" : `${toReview} finished sessions are`} waiting for your review.{" "}
          <Link href="/sessions" className="text-link">Rate your expert</Link>
        </p>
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
          <Link href="/sessions" className="btn btn-sm w-fit">See my sessions</Link>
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
            <Link href="/experts" className="btn btn-sm w-fit">Find an expert</Link>
          </section>
        )}
      </div>
    </div>
  );
}
