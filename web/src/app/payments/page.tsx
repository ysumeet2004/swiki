import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatMoney } from "@/lib/format";
import { AppPage, EmptyState } from "@/components/app-page";

export const metadata: Metadata = { title: "Payments" };

/** What happened to each payment: still held by a live booking, spent on a finished one, or refunded. */
const OUTCOME: Record<string, { label: string; badge: string }> = {
  PENDING: { label: "Paid, waiting for the expert", badge: "PENDING" },
  CONFIRMED: { label: "Paid", badge: "CONFIRMED" },
  COMPLETED: { label: "Paid", badge: "COMPLETED" },
  DECLINED: { label: "Refunded", badge: "DECLINED" },
  CANCELLED: { label: "Refunded", badge: "CANCELLED" },
};

export default function PaymentsPage() {
  return (
    <AppPage title="Payments" lead="Every session you paid for. Declined and cancelled sessions are refunded in full.">
      <Payments />
    </AppPage>
  );
}

async function Payments() {
  await connection();
  const user = await requireUser(["STUDENT"], "/payments");
  // Only bookings that were actually paid have a payment reference.
  const paid = await db.booking.findMany({
    where: { studentId: user.id, paymentRef: { not: null } },
    orderBy: { createdAt: "desc" },
    include: { expert: { include: { user: { select: { name: true } } } } },
  });

  if (paid.length === 0) {
    return (
      <EmptyState title="No payments yet">
        <p className="text-sm text-muted">When you book a session, the receipt shows up here.</p>
        <Link href="/experts" className="btn w-fit">Find an expert</Link>
      </EmptyState>
    );
  }

  const total = (b: (typeof paid)[number]) => b.price + b.platformFee;
  const refunded = paid.filter((b) => b.status === "DECLINED" || b.status === "CANCELLED");
  const kept = paid.filter((b) => !refunded.includes(b));
  // Bookings in one currency are the norm; sum per currency so mixed currencies are never added together.
  const sums = (list: typeof paid) =>
    Object.entries(list.reduce<Record<string, number>>((acc, b) => ({ ...acc, [b.currency]: (acc[b.currency] ?? 0) + total(b) }), {}))
      .map(([cur, n]) => formatMoney(n, cur))
      .join(" + ") || formatMoney(0, "INR");

  return (
    <div className="grid gap-(--space-xl)">
      <dl className="grid gap-(--gap-columns) md:grid-cols-2">
        <div className="card card-lime grid gap-(--space-xs)"><dt className="font-semibold">Spent on sessions</dt><dd className="m-0 figure-num">{sums(kept)}</dd></div>
        <div className="card grid gap-(--space-xs)"><dt className="font-semibold">Refunded</dt><dd className="m-0 figure-num">{sums(refunded)}</dd></div>
      </dl>
      <div className="card overflow-x-auto p-(--space-md)">
        <table className="table min-w-[40rem]">
          <thead>
            <tr>
              <th scope="col">Session</th>
              <th scope="col">Booked on</th>
              <th scope="col" className="text-right">Price</th>
              <th scope="col" className="text-right">Fee</th>
              <th scope="col" className="text-right">Total</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {paid.map((b) => {
              const o = OUTCOME[b.status] ?? { label: b.status, badge: b.status };
              return (
                <tr key={b.id}>
                  <td>{b.expert.user.name}<div className="text-xs text-muted">{b.topic}, {formatDate(b.startsAt, user.timezone)}</div></td>
                  <td className="num">{formatDate(b.createdAt, user.timezone)}<div className="text-xs text-muted">Ref {b.paymentRef}</div></td>
                  <td className="num text-right">{formatMoney(b.price, b.currency)}</td>
                  <td className="num text-right">{formatMoney(b.platformFee, b.currency)}</td>
                  <td className="num text-right font-semibold">{formatMoney(total(b), b.currency)}</td>
                  <td><span className={`badge badge-${o.badge}`}>{o.label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Payments are in test mode. No real money has moved.</p>
    </div>
  );
}
