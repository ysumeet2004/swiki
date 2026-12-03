import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Search01Icon, StarIcon } from "@hugeicons/core-free-icons";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { FIELDS, fieldLabel } from "@/lib/domain";
import { formatMoney, initials } from "@/lib/format";
import { Icon } from "@/components/icon";

export const metadata: Metadata = { title: "Find an expert" };

export default function ExpertsPage(props: PageProps<"/experts">) {
  return (
    <div className="page py-(--space-2xl)">
      <div className="mb-(--space-xl) grid gap-(--space-md)">
        <h1 className="text-(length:--text-display-s)">Find someone who hires in your field</h1>
        <p className="max-w-[52ch] text-(length:--text-lead) text-ink-2">Every expert is a working professional we have checked. Prices are set by them and shown before you book.</p>
      </div>
      <Suspense fallback={<DirectorySkeleton />}>
        <Directory searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Directory({ searchParams }: { searchParams: PageProps<"/experts">["searchParams"] }) {
  await connection();
  // Browsing and booking experts is the student side of the product; experts work from their own dashboard.
  if ((await getCurrentUser())?.role === "EXPERT") redirect("/dashboard");
  const sp = await searchParams;
  const field = typeof sp.field === "string" && FIELDS.some((f) => f.slug === sp.field) ? sp.field : "";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";

  const experts = await db.expertProfile.findMany({
    where: {
      status: "APPROVED",
      ...(field ? { fields: { contains: field } } : {}),
      ...(q
        ? { OR: [{ user: { name: { contains: q } } }, { title: { contains: q } }, { company: { contains: q } }, { skills: { contains: q } }] }
        : {}),
    },
    orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }],
    include: { user: { select: { name: true } } },
  });

  const href = (f: string) => {
    const p = new URLSearchParams();
    if (f) p.set("field", f);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/experts?${s}` : "/experts";
  };

  return (
    <div className="grid gap-(--space-xl)">
      <div className="grid gap-(--space-md)">
        <form role="search" action="/experts" className="flex max-w-xl gap-(--space-xs)">
          {field && <input type="hidden" name="field" value={field} />}
          <label htmlFor="q" className="visually-hidden">Search experts by name, role or skill</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Search by role or skill, e.g. system design" className="input" />
          <button type="submit" className="btn btn-primary" aria-label="Search">
            <Icon icon={Search01Icon} />
          </button>
        </form>
        <nav aria-label="Filter by field" className="-mx-(--gutter) overflow-x-auto px-(--gutter) pb-(--space-2xs)">
          <ul className="flex w-max gap-(--space-xs)">
            <li><Link href={href("")} className="chip" aria-current={!field ? "page" : undefined}>All fields</Link></li>
            {FIELDS.map((f) => (
              <li key={f.slug}>
                <Link href={href(f.slug)} className="chip" aria-current={field === f.slug ? "page" : undefined}>{f.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <p className="text-sm text-muted" role="status">
        {experts.length === 1 ? "1 expert" : `${experts.length} experts`}
        {field ? ` in ${fieldLabel(field).toLowerCase()}` : ""}
        {q ? ` matching "${q}"` : ""}
      </p>

      {experts.length === 0 ? (
        <div className="well stack max-w-xl">
          <p className="font-semibold">No experts match yet</p>
          <p className="text-sm text-muted">Try another field or a broader search. New experts join every week.</p>
          <Link href="/experts" className="btn w-fit">Clear filters</Link>
        </div>
      ) : (
        <ul className="grid gap-(--gap-columns) sm:grid-cols-2 lg:grid-cols-3">
          {experts.map((e) => (
            <li key={e.id} className="card grid content-start gap-(--space-md)">
              <div className="flex items-center gap-(--space-sm)">
                <span className="avatar" aria-hidden="true">{initials(e.user.name)}</span>
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight">{e.user.name}</h2>
                  <p className="truncate text-sm text-muted" title={e.title}>{e.title}</p>
                </div>
              </div>
              <p className="text-sm">{e.company}</p>
              <ul className="flex flex-wrap gap-(--space-2xs)" aria-label="Fields">
                {e.fields.split(",").map((f) => (
                  <li key={f} className="tag">{fieldLabel(f)}</li>
                ))}
              </ul>
              <div className="flex items-end justify-between gap-(--space-sm) border-t border-dashed border-rule pt-(--space-md)">
                <div>
                  <p className="font-display text-2xl font-bold num">{formatMoney(e.price, e.currency)}</p>
                  <p className="text-sm text-muted">{e.durationMin} minute session</p>
                </div>
                {e.ratingCount > 0 ? (
                  <p className="badge">
                    <Icon icon={StarIcon} size={14} />
                    <span className="num">{e.ratingAvg.toFixed(1)}</span>
                    <span className="text-muted">({e.ratingCount})</span>
                    <span className="visually-hidden">reviews</span>
                  </p>
                ) : (
                  <p className="badge">New</p>
                )}
              </div>
              <Link href={`/experts/${e.id}`} className="btn btn-sm" aria-label={`View ${e.user.name}'s profile`}>View profile</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DirectorySkeleton() {
  return (
    <ul className="grid gap-(--gap-columns) sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading experts">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <li key={i} className="card grid gap-(--space-md)">
          <div className="skeleton w-1/2" />
          <div className="skeleton w-3/4" />
          <div className="skeleton w-1/3" />
        </li>
      ))}
    </ul>
  );
}
