import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Linkedin01Icon, StarIcon } from "@hugeicons/core-free-icons";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fieldLabel, platformFee } from "@/lib/domain";
import { formatDate, formatMoney, formatTime, initials, tzShort } from "@/lib/format";
import { openSlots } from "@/lib/slots";
import { Icon } from "@/components/icon";
import { BookingPanel } from "./booking-panel";

export const metadata: Metadata = { title: "Expert profile" };

export default function ExpertPage(props: PageProps<"/experts/[id]">) {
  return (
    <div className="page py-(--space-2xl)">
      <Suspense fallback={<div className="card stack"><div className="skeleton w-1/3" /><div className="skeleton w-2/3" /></div>}>
        <Profile params={props.params} />
      </Suspense>
    </div>
  );
}

async function Profile({ params }: { params: PageProps<"/experts/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const [expert, viewer] = await Promise.all([
    db.expertProfile.findFirst({
      where: { id, status: "APPROVED" },
      include: {
        user: { select: { name: true } },
        bookings: {
          where: { review: { isNot: null } },
          orderBy: { startsAt: "desc" },
          take: 6,
          select: { id: true, startsAt: true, review: true, student: { select: { name: true } } },
        },
      },
    }),
    getCurrentUser(),
  ]);
  if (!expert) notFound();
  // Experts may preview their own public profile, but not browse other experts like a student would.
  if (viewer?.role === "EXPERT" && expert.userId !== viewer.id) redirect("/dashboard");
  const ownProfile = viewer?.role === "EXPERT";

  const viewerTz = viewer?.timezone ?? "Asia/Kolkata";
  const slots = await openSlots(expert.id);
  const fee = platformFee(expert.price);

  // Group slots by the student's local date for the picker.
  const days: { key: string; label: string; slots: { iso: string; label: string }[] }[] = [];
  for (const s of slots) {
    const label = formatDate(s, viewerTz);
    let day = days.find((d) => d.label === label);
    if (!day) days.push((day = { key: s.toISOString().slice(0, 10) + label, label, slots: [] }));
    day.slots.push({ iso: s.toISOString(), label: formatTime(s, viewerTz) });
  }

  return (
    <div className="grid gap-(--space-2xl) lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
      <article className="grid gap-(--space-xl)">
        <header className="flex flex-wrap items-center gap-(--space-lg)">
          <span className="avatar avatar-lg" aria-hidden="true">{initials(expert.user.name)}</span>
          <div className="grid gap-(--space-2xs)">
            <h1 className="text-(length:--text-display-s)">{expert.user.name}</h1>
            <p className="text-(length:--text-lead)">{expert.title}</p>
            <p className="text-muted">{expert.company}</p>
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-(--space-md) sm:grid-cols-4">
          <div className="border-l-(length:--border-width) border-ink pl-(--space-md)">
            <dt className="text-sm text-muted">Rating</dt>
            <dd className="m-0 font-display text-2xl font-bold num">
              {expert.ratingCount ? expert.ratingAvg.toFixed(1) : "New"}
            </dd>
          </div>
          <div className="border-l-(length:--border-width) border-ink pl-(--space-md)">
            <dt className="text-sm text-muted">Reviews</dt>
            <dd className="m-0 font-display text-2xl font-bold num">{expert.ratingCount}</dd>
          </div>
          <div className="border-l-(length:--border-width) border-ink pl-(--space-md)">
            <dt className="text-sm text-muted">Experience</dt>
            <dd className="m-0 font-display text-2xl font-bold num">{expert.yearsExp} years</dd>
          </div>
          <div className="border-l-(length:--border-width) border-ink pl-(--space-md)">
            <dt className="text-sm text-muted">Session</dt>
            <dd className="m-0 font-display text-2xl font-bold num">{expert.durationMin} min</dd>
          </div>
        </dl>

        <section className="stack">
          <h2 className="text-(length:--text-xl)">What a session looks like</h2>
          <p className="text-(length:--text-lead) leading-relaxed">{expert.bio}</p>
          <ul className="flex flex-wrap gap-(--space-2xs)" aria-label="Fields and skills">
            {expert.fields.split(",").map((f) => <li key={f} className="tag">{fieldLabel(f)}</li>)}
            {expert.skills.split(",").filter(Boolean).map((s) => <li key={s} className="tag">{s.trim()}</li>)}
          </ul>
          {expert.linkedinUrl && (
            <a href={expert.linkedinUrl} className="inline-flex w-fit items-center gap-(--space-2xs) text-link" rel="noopener noreferrer" target="_blank">
              <Icon icon={Linkedin01Icon} />
              LinkedIn profile
            </a>
          )}
        </section>

        <section className="stack">
          <h2 className="text-(length:--text-xl)">What students said</h2>
          {expert.bookings.length === 0 ? (
            <p className="muted">No reviews yet. Students review after their session.</p>
          ) : (
            <ul className="grid gap-(--space-md) md:grid-cols-2">
              {expert.bookings.map((b) => (
                <li key={b.id} className="well grid gap-(--space-xs)">
                  <p className="flex items-center gap-(--space-2xs) font-semibold">
                    <Icon icon={StarIcon} size={16} />
                    <span className="num">{b.review!.rating}</span>
                    <span className="visually-hidden">out of 5</span>
                  </p>
                  <blockquote className="m-0">{b.review!.comment}</blockquote>
                  <p className="text-sm text-muted">
                    {b.student.name.split(" ")[0]}, <time dateTime={b.startsAt.toISOString()}>{formatDate(b.startsAt, viewerTz)}</time>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </article>

      <aside className="lg:sticky lg:top-24">
        {ownProfile ? (
          <div className="card stack">
            <p className="font-semibold">This is how students see your profile.</p>
            <p className="text-sm text-muted">They book from this panel. Change your price or bio in settings.</p>
            <Link href="/settings" className="btn w-fit">Edit pricing and profile</Link>
          </div>
        ) : viewer?.role === "ADMIN" ? (
          <div className="card stack">
            <p className="font-semibold">Only student accounts can book sessions.</p>
            <Link href="/dashboard" className="btn w-fit">Back to dashboard</Link>
          </div>
        ) : (
          <BookingPanel
            expertId={expert.id}
            expertName={expert.user.name.split(" ")[0]!}
            price={formatMoney(expert.price, expert.currency)}
            fee={formatMoney(fee, expert.currency)}
            total={formatMoney(expert.price + fee, expert.currency)}
            tzLabel={tzShort(viewerTz)}
            days={days}
            signedIn={!!viewer}
          />
        )}
      </aside>
    </div>
  );
}
