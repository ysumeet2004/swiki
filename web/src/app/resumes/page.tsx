import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fieldLabel, scoreBand } from "@/lib/domain";
import { formatDate } from "@/lib/format";
import { AppPage, EmptyState } from "@/components/app-page";

export const metadata: Metadata = { title: "My resumes" };

export default function ResumesPage() {
  return (
    <AppPage title="My resumes" lead="Every version you have scanned, newest first, so you can see what moved your score." actions={<Link href="/resume" className="btn btn-primary">Scan a new version</Link>}>
      <Resumes />
    </AppPage>
  );
}

async function Resumes() {
  await connection();
  const user = await requireUser(["STUDENT"], "/resumes");
  const reports = await db.resume.findMany({ where: { userId: user.id, deletedAt: null }, orderBy: { createdAt: "desc" } });

  if (reports.length === 0) {
    return (
      <EmptyState title="No reports yet">
        <p className="text-sm text-muted">Your first check takes under a minute and shows what to fix first.</p>
        <Link href="/resume" className="btn w-fit">Score my resume</Link>
      </EmptyState>
    );
  }

  const best = Math.max(...reports.map((r) => r.score));
  return (
    <div className="grid gap-(--space-xl)">
      <dl className="grid gap-(--gap-columns) md:grid-cols-3">
        <div className="card card-lime grid gap-(--space-xs)"><dt className="font-semibold">Latest</dt><dd className="m-0 figure-num">{reports[0]!.score}</dd></div>
        <div className="card card-lav grid gap-(--space-xs)"><dt className="font-semibold">Best so far</dt><dd className="m-0 figure-num">{best}</dd></div>
        <div className="card grid gap-(--space-xs)"><dt className="font-semibold">Versions scanned</dt><dd className="m-0 figure-num">{reports.length}</dd></div>
      </dl>
      <div className="card overflow-x-auto p-(--space-md)">
        <table className="table min-w-[36rem]">
          <thead>
            <tr>
              <th scope="col">File</th>
              <th scope="col">Field</th>
              <th scope="col" className="text-right">Impact</th>
              <th scope="col" className="text-right">Structure</th>
              <th scope="col" className="text-right">Keywords</th>
              <th scope="col" className="text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/resume/${r.id}`} className="font-semibold text-ink">{r.fileName}</Link>
                  <div className="text-xs text-muted"><time dateTime={r.createdAt.toISOString()}>{formatDate(r.createdAt, user.timezone)}</time></div>
                </td>
                <td>{fieldLabel(r.targetField)}</td>
                <td className="num text-right">{r.impact}</td>
                <td className="num text-right">{r.structure}</td>
                <td className="num text-right">{r.keywords}</td>
                <td className="text-right"><span className={`badge badge-${scoreBand(r.score).key} num`}>{r.score}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
