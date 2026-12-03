import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requestNow } from "@/lib/time";
import { getCurrentUser } from "@/lib/auth";
import { fieldLabel, FREE_ANALYSES_PER_30_DAYS, scoreBand } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Scan a resume" };

export default function ResumePage() {
  return (
    <div className="page py-(--space-2xl)">
      <div className="mb-(--space-xl) grid gap-(--space-md)">
        <h1 className="text-(length:--text-display-s)">Score your resume</h1>
        <p className="max-w-[54ch] text-(length:--text-lead) text-ink-2">
          Upload a PDF or Word file. You get a score out of 100, three sub-scores and a ranked list of what to fix first.
        </p>
      </div>
      <Suspense fallback={<div className="card stack"><div className="skeleton w-1/3" /><div className="skeleton w-2/3" /></div>}>
        <ResumeWorkspace />
      </Suspense>
    </div>
  );
}

async function ResumeWorkspace() {
  await connection();
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="card card-lime stack max-w-2xl">
        <h2 className="text-(length:--text-xl)">Create a free account to get your score</h2>
        <p>Your reports are saved so you can compare versions as you improve.</p>
        <div className="flex flex-wrap gap-(--space-sm)">
          <Link href="/signup?next=/resume" className="btn btn-primary">Sign up free</Link>
          <Link href="/login?next=/resume" className="btn">Log in</Link>
        </div>
      </div>
    );
  }
  // Resume scanning is a student feature; experts and admins have their own workspace.
  if (user.role !== "STUDENT") redirect("/dashboard");

  const since = new Date(requestNow() - 30 * 86400000);
  const [recent, used] = await Promise.all([
    db.resume.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { createdAt: "desc" }, take: 3 }),
    // Deleted reports still use up a free check.
    db.resume.count({ where: { userId: user.id, createdAt: { gte: since } } }),
  ]);
  const left = Math.max(0, FREE_ANALYSES_PER_30_DAYS - used);

  return (
    <div className="grid gap-(--space-2xl) lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
      <UploadForm defaultField={user.field ?? ""} left={left} />
      <section className="stack" aria-labelledby="recent-head">
        <h2 id="recent-head" className="text-(length:--text-xl)">Recent reports</h2>
        {recent.length === 0 ? (
          <p className="well text-sm">Nothing yet. Your first report will appear here so you can track your score across versions.</p>
        ) : (
          <>
            <ul className="grid gap-(--space-sm)">
              {recent.map((r) => (
                <li key={r.id} className="well flex items-center justify-between gap-(--space-sm)">
                  <div className="min-w-0">
                    <Link href={`/resume/${r.id}`} className="block truncate font-semibold text-ink">{r.fileName}</Link>
                    <div className="text-xs text-muted">{fieldLabel(r.targetField)}, <time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, user.timezone)}</time></div>
                  </div>
                  <span className={`badge badge-${scoreBand(r.score).key} num`}>{r.score}</span>
                </li>
              ))}
            </ul>
            <Link href="/resumes" className="btn btn-sm w-fit">All my resumes</Link>
          </>
        )}
      </section>
    </div>
  );
}
