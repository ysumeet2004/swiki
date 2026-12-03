import Link from "next/link";
import type { CurrentUser } from "@/lib/auth";
import { formatDateTime, formatMoney, tzShort } from "@/lib/format";
import { zonedParts, zonedToUtc } from "@/lib/time";
import { loadExpertBookings } from "@/lib/expert-data";
import { AnimatedNumber } from "@/components/animated-number";
import { RequestList, ToCloseList } from "@/app/sessions/expert-sessions";

export async function ExpertDashboard({ user }: { user: CurrentUser }) {
  const data = await loadExpertBookings(user.id);
  if (!data) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  const { profile, requests, upcoming, toClose, completed } = data;

  const tz = profile.timezone;
  const p = zonedParts(new Date(), tz);
  const monthStart = zonedToUtc(p.y, p.m, 1, 0, tz);
  const earned = completed.filter((b) => b.startsAt >= monthStart).reduce((sum, b) => sum + b.price, 0);
  const noHours = profile.availability.length === 0;

  return (
    <div className="grid gap-(--space-xl)">
      <header className="flex flex-wrap items-end justify-between gap-(--space-md)">
        <div>
          <h1 className="text-(length:--text-display-s)">Hi {user.name.split(" ")[0]}</h1>
          <p className="text-muted">{profile.title}, {profile.company}</p>
        </div>
        <div className="flex flex-wrap gap-(--space-xs)">
          {profile.status === "APPROVED" && <Link href={`/experts/${profile.id}`} className="btn">View public profile</Link>}
          <Link href="/availability" className="btn btn-primary">Set my hours</Link>
        </div>
      </header>

      {profile.status === "PENDING" && (
        <p role="status" className="alert alert-info">
          Your application is being reviewed. Students can book you once it is approved. Meanwhile, <Link href="/availability" className="text-link">set your hours</Link> and <Link href="/settings" className="text-link">check your price</Link>.
        </p>
      )}
      {profile.status === "REJECTED" && (
        <p role="status" className="alert">Your application was not approved this time. Reply to our email if you would like us to look again.</p>
      )}
      {noHours && profile.status === "APPROVED" && (
        <p role="status" className="alert">You have no open hours, so students cannot book you. <Link href="/availability" className="text-link">Open a day</Link></p>
      )}

      <div className="grid gap-(--gap-columns) md:grid-cols-3">
        <section className="card card-lime grid gap-(--space-md)" aria-label="Requests waiting">
          <p className="font-semibold">Requests waiting</p>
          <AnimatedNumber value={requests.length} className="figure-num" />
          <p className="text-sm">Unanswered requests expire, so reply soon.</p>
        </section>
        <section className="card card-lav grid gap-(--space-md)" aria-label="Confirmed sessions ahead">
          <p className="font-semibold">Confirmed ahead</p>
          <AnimatedNumber value={upcoming.length} className="figure-num" />
          <p className="text-sm">Next: {upcoming[0] ? `${formatDateTime(upcoming[0].startsAt, tz)} ${tzShort(tz)}` : "nothing booked"}</p>
        </section>
        <section className="card card-ink grid gap-(--space-md)" aria-label="Earned this month">
          <p className="font-semibold">Earned this month</p>
          <p className="figure-num">{formatMoney(earned, profile.currency)}</p>
          <Link href="/earnings" className="text-sm text-on-ink">See earnings</Link>
        </section>
      </div>

      <RequestList requests={requests} tz={tz} />
      <ToCloseList toClose={toClose} tz={tz} />
      <Link href="/sessions" className="btn w-fit">All sessions</Link>
    </div>
  );
}
