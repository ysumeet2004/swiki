import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create a student account" };

export default function SignupPage(props: PageProps<"/signup">) {
  return (
    <div className="page grid gap-(--space-2xl) py-(--space-2xl) md:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] md:items-start">
      <div className="stack md:sticky md:top-28">
        <h1 className="text-(length:--text-display-s)">Make your resume count</h1>
        <p className="max-w-[40ch] text-(length:--text-lead) text-ink-2">A free account gets you resume scores with ranked fixes and lets you book mock interviews.</p>
        <p className="text-sm">
          Working professional? <Link href="/become-expert" className="text-link">Apply to coach instead</Link>
        </p>
      </div>
      <div className="card stack p-(--space-xl)">
        <Suspense>
          <SignupWithNext searchParams={props.searchParams} />
        </Suspense>
        <p className="text-sm">
          Already have an account? <Link href="/login" className="text-link">Log in</Link>
        </p>
      </div>
    </div>
  );
}

async function SignupWithNext({ searchParams }: { searchParams: PageProps<"/signup">["searchParams"] }) {
  const sp = await searchParams;
  return <SignupForm next={typeof sp.next === "string" ? sp.next : ""} />;
}
