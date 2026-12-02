import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="page grid gap-(--space-2xl) py-(--space-2xl) md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] md:items-center">
      <div className="stack">
        <h1 className="text-(length:--text-display-s)">Welcome back</h1>
        <p className="max-w-[40ch] text-(length:--text-lead) text-ink-2">Pick up where you left off: your scores, your sessions and your requests.</p>
      </div>
      <div className="card stack p-(--space-xl)">
        <Suspense>
          <LoginFormWithNext searchParams={props.searchParams} />
        </Suspense>
        <p className="text-sm">
          New here? <Link href="/signup" className="text-link">Create a free student account</Link>
        </p>
      </div>
    </div>
  );
}

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  return <LoginForm next={next} />;
}
