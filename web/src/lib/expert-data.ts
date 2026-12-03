import "server-only";
import { db } from "./db";
import { requestNow } from "./time";

/** An expert's profile with every booking that reached them, split the way the expert pages use it. */
export async function loadExpertBookings(userId: string) {
  const profile = await db.expertProfile.findUnique({
    where: { userId },
    include: {
      availability: true,
      bookings: {
        where: { status: { in: ["PENDING", "CONFIRMED", "COMPLETED", "DECLINED", "CANCELLED"] } },
        orderBy: { startsAt: "asc" },
        include: { student: { select: { name: true, college: true } }, review: true },
      },
    },
  });
  if (!profile) return null;

  const now = requestNow();
  const ends = (b: { startsAt: Date; durationMin: number }) => b.startsAt.getTime() + b.durationMin * 60000;
  const requests = profile.bookings.filter((b) => b.status === "PENDING" && b.startsAt.getTime() > now);
  const confirmed = profile.bookings.filter((b) => b.status === "CONFIRMED");
  const upcoming = confirmed.filter((b) => ends(b) > now);
  const toClose = confirmed.filter((b) => ends(b) <= now);
  const history = profile.bookings.filter((b) => ["COMPLETED", "DECLINED", "CANCELLED"].includes(b.status)).reverse();
  const completed = profile.bookings.filter((b) => b.status === "COMPLETED");

  return { profile, requests, upcoming, toClose, history, completed };
}

export type ExpertBookings = NonNullable<Awaited<ReturnType<typeof loadExpertBookings>>>;
export type ExpertBooking = ExpertBookings["profile"]["bookings"][number];
