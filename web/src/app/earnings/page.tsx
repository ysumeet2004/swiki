import type { Metadata } from "next";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { loadExpertBookings } from "@/lib/expert-data";
import { formatDateTime, formatMoney, tzShort } from "@/lib/format";
import { zonedParts, zonedToUtc } from "@/lib/time";
import { AppPage, EmptyState } from "@/components/app-page";

export const metadata: Metadata = { title: "Earnings" };

const MONTHS = 6;

export default function EarningsPage() {
  return (
    <AppPage title="Earnings" lead="You keep your full session price. The platform fee is paid by the student on top.">
      <Earnings />
    </AppPage>
  );
}

async function Earnings() {
  await connection();
  const user = await requireUser(["EXPERT"], "/earnings");
  const data = await loadExpertBookings(user.id);
  if (!data) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  const { profile, completed, upcoming, toClose } = data;
  const tz = profile.timezone;
  const money = (n: number) => formatMoney(n, profile.currency);
  const sum = (list: { price: number }[]) => list.reduce((s, b) => s + b.price, 0);

  // Month buckets in the expert's own timezone, newest first.
  const now = zonedParts(new Date(), tz);
  const months = Array.from({ length: MONTHS }, (_, i) => {
    const m0 = now.m - i; // may go to zero or below; normalise to year/month
    const y = now.y + Math.floor((m0 - 1) / 12);
    const m = ((((m0 - 1) % 12) + 12) % 12) + 1;
    const start = zonedToUtc(y, m, 1, 0, tz);
    const end = zonedToUtc(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1, 0, tz);
    const rows = completed.filter((b) => b.startsAt >= start && b.startsAt < end);
    const label = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
    return { label, sessions: rows.length, total: sum(rows) };
  });
  const best = Math.max(1, ...months.map((m) => m.total));

  return (
    <div className="grid gap-(--space-xl)">
      <dl className="grid gap-(--gap-columns) md:grid-cols-3">
        <div className="card card-ink grid gap-(--space-xs)">
          <dt className="font-semibold">This month</dt>
          <dd className="m-0 figure-num">{money(months[0]!.total)}</dd>
          <dd className="m-0 text-sm">{months[0]!.sessions} completed sessions</dd>
        </div>
        <div className="card card-lime grid gap-(--space-xs)">
          <dt className="font-semibold">All time</dt>
          <dd className="m-0 figure-num">{money(sum(completed))}</dd>
          <dd className="m-0 text-sm">{completed.length} completed sessions</dd>
        </div>
        <div className="card card-lav grid gap-(--space-xs)">
          <dt className="font-semibold">Booked, not yet earned</dt>
          <dd className="m-0 figure-num">{money(sum(upcoming) + sum(toClose))}</dd>
          <dd className="m-0 text-sm">{toClose.length > 0 ? `${toClose.length} finished ${toClose.length === 1 ? "session needs" : "sessions need"} marking as done` : "From confirmed sessions ahead"}</dd>
        </div>
      </dl>

      <section className="card stack" aria-labelledby="months-head">
        <h2 id="months-head" className="text-(length:--text-xl)">Last {MONTHS} months</h2>
        <table className="table">
          <thead>
            <tr><th scope="col">Month</th><th scope="col">Sessions</th><th scope="col" className="w-1/2"><span className="visually-hidden">Share</span></th><th scope="col" className="text-right">Earned</th></tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.label}>
                <td>{m.label}</td>
                <td className="num">{m.sessions}</td>
                <td><div className="track band-high" aria-hidden="true"><i style={{ width: `${(m.total / best) * 100}%` }} /></div></td>
                <td className="num text-right">{money(m.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="stack" aria-labelledby="paid-head">
        <h2 id="paid-head" className="text-(length:--text-xl)">Completed sessions</h2>
        {completed.length === 0 ? (
          <EmptyState title="Nothing earned yet">
            <p className="text-sm text-muted">Sessions count here once you mark them as done after the call.</p>
          </EmptyState>
        ) : (
          <div className="card overflow-x-auto p-(--space-md)">
            <table className="table min-w-[32rem]">
              <thead>
                <tr><th scope="col">Student</th><th scope="col">When ({tzShort(tz)})</th><th scope="col" className="text-right">You earn</th></tr>
              </thead>
              <tbody>
                {[...completed].reverse().map((b) => (
                  <tr key={b.id}>
                    <td>{b.student.name}<div className="text-xs text-muted">{b.topic}</div></td>
                    <td className="num">{formatDateTime(b.startsAt, tz)}</td>
                    <td className="num text-right">{formatMoney(b.price, b.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-muted">Payouts are in test mode. Amounts are before any tax or transfer charges.</p>
      </section>
    </div>
  );
}
