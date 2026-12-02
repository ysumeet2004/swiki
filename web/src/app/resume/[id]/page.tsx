import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldLabel } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import type { Fix } from "@/lib/resume/analyze";
import { ScoreRing, SubScore } from "@/components/score-ring";
import { deleteResume } from "@/app/actions/resume";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Resume report" };

export default function ReportPage(props: PageProps<"/resume/[id]">) {
  return (
    <div className="page py-(--space-2xl)">
      <Suspense fallback={<div className="card stack"><div className="skeleton w-1/3" /><div className="skeleton w-2/3" /></div>}>
        <Report params={props.params} />
      </Suspense>
    </div>
  );
}

async function Report({ params }: { params: PageProps<"/resume/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const user = await requireUser(["STUDENT"], `/resume/${id}`);
  const r = await db.resume.findFirst({ where: { id, userId: user.id, deletedAt: null } });
  if (!r) notFound();

  const fixes = JSON.parse(r.fixes) as Fix[];
  const found = JSON.parse(r.found) as string[];
  const missing = JSON.parse(r.missing) as string[];
  const previous = await db.resume.findFirst({
    where: { userId: user.id, deletedAt: null, createdAt: { lt: r.createdAt } },
    orderBy: { createdAt: "desc" },
    select: { score: true },
  });
  const delta = previous ? r.score - previous.score : null;

  return (
    <div className="grid gap-(--space-xl)">
      <header className="flex flex-wrap items-end justify-between gap-(--space-md)">
        <div className="grid gap-(--space-2xs)">
          <h1 className="text-(length:--text-display-s)">Your resume report</h1>
          <p className="text-muted">
            {r.fileName}, scored for {fieldLabel(r.targetField).toLowerCase()} on{" "}
            <time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, user.timezone)}</time>
          </p>
        </div>
        <div className="flex flex-wrap gap-(--space-xs)">
          <Link href="/resume" className="btn">Score a new version</Link>
          <Link href={`/experts?field=${r.targetField}`} className="btn btn-primary">Practise with an expert</Link>
        </div>
      </header>

      <section className="card grid gap-(--space-xl) md:grid-cols-[auto_minmax(0,1fr)] md:items-center" aria-label="Scores">
        <ScoreRing score={r.score} />
        <div className="grid gap-(--space-md)">
          {delta !== null && (
            <p className="text-sm">
              <span className="font-semibold num">{delta > 0 ? `Up ${delta}` : delta < 0 ? `Down ${-delta}` : "No change"}</span>{" "}
              <span className="text-muted">from your previous report</span>
            </p>
          )}
          <SubScore label="Impact: verbs and numbers in your points" value={r.impact} />
          <SubScore label="Structure: sections, contact details, length" value={r.structure} />
          <SubScore label={`Keywords for ${fieldLabel(r.targetField).toLowerCase()}`} value={r.keywords} />
          <p className="text-xs text-muted">Weighted 40, 35 and 25 into the overall score. {r.wordCount} words read.</p>
        </div>
      </section>

      <div className="grid gap-(--space-xl) lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
        <section className="stack" aria-labelledby="fixes-head">
          <h2 id="fixes-head" className="text-(length:--text-xl)">Fix these first</h2>
          {fixes.length === 0 ? (
            <p className="well">Nothing major to fix. Book a mock interview to practise talking through it.</p>
          ) : (
            <ol className="grid gap-(--space-sm)">
              {fixes.map((f, i) => (
                <li key={i} className="well grid grid-cols-[auto_minmax(0,1fr)] gap-(--space-md)">
                  <span className={`badge h-fit badge-${f.priority === "high" ? "low" : f.priority === "medium" ? "mid" : "high"}`}>
                    {f.priority === "high" ? "High" : f.priority === "medium" ? "Medium" : "Low"}
                  </span>
                  <div>
                    <p className="font-semibold">{f.title}</p>
                    <p className="text-sm text-ink-2">{f.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card card-alt stack" aria-labelledby="kw-head">
          <h2 id="kw-head" className="text-(length:--text-xl)">Keywords</h2>
          <div>
            <p className="label mb-(--space-xs)">Found ({found.length})</p>
            {found.length ? (
              <ul className="flex flex-wrap gap-(--space-2xs)">{found.map((k) => <li key={k} className="badge badge-high">{k}</li>)}</ul>
            ) : <p className="text-sm text-muted">None of the usual terms for this field.</p>}
          </div>
          <div>
            <p className="label mb-(--space-xs)">Worth adding if you have used them</p>
            <ul className="flex flex-wrap gap-(--space-2xs)">{missing.slice(0, 12).map((k) => <li key={k} className="badge">{k}</li>)}</ul>
          </div>
        </section>
      </div>

      <form action={deleteResume} className="flex justify-end">
        <input type="hidden" name="id" value={r.id} />
        <SubmitButton className="btn btn-quiet btn-sm" pendingLabel="Deleting…">Delete this report</SubmitButton>
      </form>
    </div>
  );
}
