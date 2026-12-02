import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowRight01Icon, StarIcon } from "@hugeicons/core-free-icons";
import { db } from "@/lib/db";
import { fieldLabel, FIELDS, FREE_ANALYSES_PER_30_DAYS, PLATFORM_FEE_RATE } from "@/lib/domain";
import { formatMoney, initials } from "@/lib/format";
import { Icon } from "@/components/icon";
import { HeroTitle } from "@/components/hero-title";
import { HeroReport } from "@/components/hero-report";
import "./landing.css";

export default function Home() {
  return (
    <>
      <section className="hero page">
        <div className="hero-copy">
          <HeroTitle text="Know your resume score before recruiters do." className="hero-head" />
          <p className="hero-lede">A free score with ranked fixes, then mock interviews with people who hire.</p>
          <div className="flex flex-wrap gap-(--space-sm)">
            <Link href="/resume" className="btn btn-primary">
              Score my resume
              <span className="btn-icon" aria-hidden="true"><Icon icon={ArrowRight01Icon} size={14} /></span>
            </Link>
            <Link href="/experts" className="btn">Browse experts</Link>
          </div>
          <p className="text-sm text-muted">Free for students. {FREE_ANALYSES_PER_30_DAYS} checks every 30 days.</p>
        </div>

        <figure className="hero-visual" role="img" aria-label="Example report: a resume scored 68 out of 100, rising to 85 as three ranked fixes are made">
          <div className="hero-blob" aria-hidden="true" />
          <HeroReport />
        </figure>
      </section>

      <section className="page band-gap">
        <div className="how-grid">
          <h2>Three numbers, one ranked list of fixes</h2>
          <dl className="how-list">
            <div className="card card-lime">
              <dt className="font-display text-xl font-bold">Impact</dt>
              <dd>Do your points start with what you did, and show a result in numbers?</dd>
              <dd className="how-weight">40% of the score</dd>
            </div>
            <div className="card card-lav">
              <dt className="font-display text-xl font-bold">Structure</dt>
              <dd>Clear sections, contact details, dates and a one-page length.</dd>
              <dd className="how-weight">35% of the score</dd>
            </div>
            <div className="card">
              <dt className="font-display text-xl font-bold">Keywords</dt>
              <dd>The terms screening software looks for in the field you pick.</dd>
              <dd className="how-weight">25% of the score</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="page band-gap-l">
        <div className="experts-head">
          <h2>Practise with people who hire</h2>
          <Link href="/experts" className="btn">See every expert</Link>
        </div>
        <Suspense fallback={<ExpertRowSkeleton />}>
          <FeaturedExperts />
        </Suspense>
      </section>

      <section className="booking-band band-gap">
        <div className="page booking-grid">
          <figure className="booking-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/booking-session.jpg"
              alt="Students working on laptops around shared tables in a bright workspace"
              width={1280}
              height={853}
              loading="lazy"
              decoding="async"
            />
            <figcaption className="text-xs">
              Photo by <a href="https://commons.wikimedia.org/wiki/File:CM_Deep_Ellum_12122018-28_(1).jpg">Thecommondesk</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
            </figcaption>
          </figure>
          <div className="stack booking-copy">
            <h2>Book a session in three steps</h2>
            <ol className="steps">
              <li><strong>Pick a time</strong><span>from the expert&rsquo;s open slots, shown in your timezone.</span></li>
              <li><strong>Pay the session price</strong><span>plus a {Math.round(PLATFORM_FEE_RATE * 100)}% platform fee, shown before you pay.</span></li>
              <li><strong>Meet on video</strong><span>once the expert accepts. If they decline, you get a full refund.</span></li>
            </ol>
            <Suspense fallback={null}>
              <PriceRange />
            </Suspense>
          </div>
        </div>
      </section>

      <section className="page band-gap">
        <div className="fields-grid">
          <h2>Every field, not only tech</h2>
          <ul className="flex flex-wrap gap-(--space-xs)">
            {FIELDS.map((f) => (
              <li key={f.slug}>
                <Link className="chip" href={`/experts?field=${f.slug}`}>{f.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="page band-gap">
        <div className="faq-grid">
          <h2>Questions students ask</h2>
          <div className="faq">
            <details>
              <summary>Is the resume score really free?</summary>
              <p>Yes. Every student account gets {FREE_ANALYSES_PER_30_DAYS} checks every 30 days. You only pay for sessions with experts.</p>
            </details>
            <details>
              <summary>What happens to my file?</summary>
              <p>We read the text, score it and keep only the scores and fixes. The file itself is never stored.</p>
            </details>
            <details>
              <summary>Who are the experts?</summary>
              <p>Working professionals who apply with their LinkedIn profile. We check each one before their profile goes live.</p>
            </details>
            <details>
              <summary>Can I coach on Swiki?</summary>
              <p>If you have a year or more of work experience, <Link href="/become-expert">apply as an expert</Link>. You set your price and your hours.</p>
            </details>
          </div>
        </div>
      </section>

      <section className="page band-gap">
        <div className="card card-lime close-band">
          <h2>Your next application deserves a second look</h2>
          <Link href="/resume" className="btn btn-primary">
            Score my resume
            <span className="btn-icon" aria-hidden="true"><Icon icon={ArrowRight01Icon} size={14} /></span>
          </Link>
        </div>
      </section>
    </>
  );
}

async function FeaturedExperts() {
  await connection();
  const experts = await db.expertProfile.findMany({
    where: { status: "APPROVED" },
    orderBy: [{ ratingCount: "desc" }, { ratingAvg: "desc" }],
    take: 3,
    include: { user: { select: { name: true } } },
  });
  if (experts.length === 0) {
    return <p className="muted">Experts are being reviewed. Check back soon.</p>;
  }
  return (
    <ul className="expert-row">
      {experts.map((e, i) => (
        <li key={e.id} className={`card expert-card ${i === 1 ? "card-alt" : ""}`}>
          <div className="expert-card-head">
            <span className="avatar" aria-hidden="true">{initials(e.user.name)}</span>
            <div className="min-w-0">
              <h3 className="text-lg">{e.user.name}</h3>
              <p className="truncate text-sm text-muted" title={`${e.title}, ${e.company}`}>{e.title}, {e.company}</p>
            </div>
          </div>
          <p className="text-sm">{fieldLabel(e.fields.split(",")[0]!)}</p>
          <div className="expert-card-price">
            <div>
              <p className="font-display text-2xl font-bold num">{formatMoney(e.price, e.currency)}</p>
              <p className="text-sm text-muted">for {e.durationMin} minutes</p>
            </div>
            {e.ratingCount > 0 && (
              <p className="badge">
                <Icon icon={StarIcon} size={14} />
                <span className="num">{e.ratingAvg.toFixed(1)}</span>
                <span className="visually-hidden">out of 5 from {e.ratingCount} reviews</span>
              </p>
            )}
          </div>
          <Link href={`/experts/${e.id}`} className="btn btn-sm w-full">View profile</Link>
        </li>
      ))}
    </ul>
  );
}

function ExpertRowSkeleton() {
  return (
    <ul className="expert-row" aria-busy="true" aria-label="Loading experts">
      {[0, 1, 2].map((i) => (
        <li key={i} className="card stack">
          <div className="skeleton w-1/2" />
          <div className="skeleton w-3/4" />
          <div className="skeleton w-1/3" />
        </li>
      ))}
    </ul>
  );
}

async function PriceRange() {
  await connection();
  const inr = await db.expertProfile.aggregate({
    where: { status: "APPROVED", currency: "INR" },
    _min: { price: true },
    _max: { price: true },
  });
  if (inr._min.price == null || inr._max.price == null) return null;
  return (
    <p className="price-range">
      Sessions listed right now run from <strong className="num">{formatMoney(inr._min.price, "INR")}</strong> to{" "}
      <strong className="num">{formatMoney(inr._max.price, "INR")}</strong>, set by each expert.
    </p>
  );
}
