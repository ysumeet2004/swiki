import type { Metadata } from "next";
import { connection } from "next/server";
import { StarIcon } from "@hugeicons/core-free-icons";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { AppPage, EmptyState } from "@/components/app-page";
import { Icon } from "@/components/icon";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage() {
  return (
    <AppPage title="Reviews" lead="What students said after their sessions. Your average shows on your public profile and decides your place in search.">
      <Reviews />
    </AppPage>
  );
}

async function Reviews() {
  await connection();
  const user = await requireUser(["EXPERT"], "/reviews");
  const profile = await db.expertProfile.findUnique({
    where: { userId: user.id },
    include: {
      bookings: {
        where: { review: { isNot: null } },
        orderBy: { startsAt: "desc" },
        select: { id: true, startsAt: true, topic: true, review: true, student: { select: { name: true } } },
      },
    },
  });
  if (!profile) return <p className="alert">Your expert profile is missing. Contact support.</p>;
  const reviews = profile.bookings;
  const byStars = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((b) => b.review!.rating === n).length }));

  if (reviews.length === 0) {
    return (
      <EmptyState title="No reviews yet">
        <p className="text-sm text-muted">Students are asked for a rating once you mark a session as done.</p>
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-(--space-xl) lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
      <section className="card stack" aria-label="Rating summary">
        <p className="figure-num">{profile.ratingAvg.toFixed(1)}</p>
        <p className="text-sm text-muted">Average from {profile.ratingCount} reviews</p>
        <table className="table">
          <tbody>
            {byStars.map((s) => (
              <tr key={s.n}>
                <th scope="row" className="num">{s.n} stars</th>
                <td className="w-full"><div className="track band-high" aria-hidden="true"><i style={{ width: `${(s.count / reviews.length) * 100}%` }} /></div></td>
                <td className="num text-right">{s.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <ul className="grid gap-(--space-md)">
        {reviews.map((b) => (
          <li key={b.id} className="card stack">
            <p className="flex items-center gap-(--space-2xs) font-semibold">
              <Icon icon={StarIcon} label="Rating" />
              <span className="num">{b.review!.rating} of 5</span>
            </p>
            <blockquote className="m-0">{b.review!.comment}</blockquote>
            <p className="text-sm text-muted">
              {b.student.name.split(" ")[0]}, {b.topic}, <time dateTime={b.startsAt.toISOString()}>{formatDate(b.startsAt, profile.timezone)}</time>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
