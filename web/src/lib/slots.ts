import "server-only";
import { db } from "./db";
import { BOOKING_LEAD_HOURS, BOOKING_WINDOW_DAYS, PAYMENT_HOLD_MINUTES } from "./domain";
import { zonedParts, zonedToUtc } from "./time";

type Window = { weekday: number; startMin: number; endMin: number };

/** Bookings that block a slot: paid or confirmed, or an unpaid hold still inside its window. */
export function blockingWhere(now = new Date()) {
  return {
    OR: [
      { status: { in: ["PENDING", "CONFIRMED"] } },
      { status: "AWAITING_PAYMENT", createdAt: { gt: new Date(now.getTime() - PAYMENT_HOLD_MINUTES * 60000) } },
    ],
  };
}

/** Every bookable start time, as UTC instants, from the expert's weekly windows. */
export function candidateSlots(windows: Window[], durationMin: number, timeZone: string, now = new Date()) {
  const earliest = now.getTime() + BOOKING_LEAD_HOURS * 3600000;
  const out: Date[] = [];
  const today = zonedParts(now, timeZone);
  for (let i = 0; i <= BOOKING_WINDOW_DAYS; i++) {
    // Step through the expert's calendar dates, not 24-hour blocks: a 23-hour DST day would otherwise be skipped.
    const cal = new Date(Date.UTC(today.y, today.m - 1, today.d + i));
    const day = { y: cal.getUTCFullYear(), m: cal.getUTCMonth() + 1, d: cal.getUTCDate(), weekday: cal.getUTCDay() };
    for (const w of windows.filter((x) => x.weekday === day.weekday)) {
      for (let start = w.startMin; start + durationMin <= w.endMin; start += durationMin) {
        const at = zonedToUtc(day.y, day.m, day.d, start, timeZone);
        if (at.getTime() >= earliest) out.push(at);
      }
    }
  }
  const seen = new Set<number>();
  return out
    .filter((d) => (seen.has(d.getTime()) ? false : (seen.add(d.getTime()), true)))
    .sort((a, b) => a.getTime() - b.getTime());
}

function overlaps(aStart: number, aMin: number, bStart: number, bMin: number) {
  return aStart < bStart + bMin * 60000 && bStart < aStart + aMin * 60000;
}

export async function openSlots(expertId: string, now = new Date()) {
  const expert = await db.expertProfile.findUnique({
    where: { id: expertId },
    include: { availability: true },
  });
  if (!expert) return [];
  const candidates = candidateSlots(expert.availability, expert.durationMin, expert.timezone, now);
  if (candidates.length === 0) return [];
  const taken = await db.booking.findMany({
    where: {
      expertId,
      startsAt: { gte: new Date(now.getTime() - 86400000) },
      ...blockingWhere(now),
    },
    select: { startsAt: true, durationMin: true },
  });
  return candidates.filter(
    (c) => !taken.some((t) => overlaps(c.getTime(), expert.durationMin, t.startsAt.getTime(), t.durationMin)),
  );
}

export async function isSlotOpen(expertId: string, startsAt: Date, now = new Date()) {
  const slots = await openSlots(expertId, now);
  return slots.some((s) => s.getTime() === startsAt.getTime());
}

/**
 * Paid requests the expert never answered are declined (and, in production, refunded) once their start time
 * passes, so a student is never left on "Waiting for expert" with their money held.
 * Called lazily on dashboard loads; a cron job can call it too.
 */
export async function expireUnansweredRequests(now = new Date()) {
  await db.booking.updateMany({
    where: { status: "PENDING", startsAt: { lte: now } },
    data: { status: "DECLINED", declineReason: "The expert did not reply before the session time. Refunded (test mode)." },
  });
}
