import type { Metadata } from "next";
import Link from "next/link";
import { ExpertApplication } from "./expert-application";

export const metadata: Metadata = { title: "Coach students on Swiki" };

export default function BecomeExpertPage() {
  return (
    <div className="page grid gap-(--space-2xl) py-(--space-2xl) lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:items-start">
      <div className="stack lg:sticky lg:top-28">
        <h1 className="text-(length:--text-display-s)">Coach the students you used to be</h1>
        <p className="max-w-[42ch] text-(length:--text-lead) text-ink-2">
          Set your own price and hours. Students book you for mock interviews and resume reviews in your field.
        </p>
        <dl className="mt-(--space-md) grid gap-(--space-md)">
          <div className="well">
            <dt className="font-semibold">You keep the session price</dt>
            <dd className="m-0 text-sm text-muted">Students pay a 10% platform fee on top of what you set.</dd>
          </div>
          <div className="well">
            <dt className="font-semibold">You approve every booking</dt>
            <dd className="m-0 text-sm text-muted">Decline anything that does not fit and the student is refunded.</dd>
          </div>
          <div className="well">
            <dt className="font-semibold">We review each application</dt>
            <dd className="m-0 text-sm text-muted">Your profile goes live once we have checked your LinkedIn.</dd>
          </div>
        </dl>
        <p className="text-sm">
          Already applied? <Link href="/login" className="text-link">Log in</Link>
        </p>
      </div>
      <ExpertApplication />
    </div>
  );
}
