import type { ReactNode } from "react";
import { Suspense } from "react";

/** Frame for a signed-in page: title, optional lead and actions, and a Suspense boundary for the data. */
export function AppPage({ title, lead, actions, children }: { title: string; lead?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="page grid gap-(--space-xl) py-(--space-2xl)">
      <header className="flex flex-wrap items-end justify-between gap-(--space-md)">
        <div className="grid gap-(--space-xs)">
          <h1 className="text-(length:--text-display-s)">{title}</h1>
          {lead && <p className="max-w-[60ch] text-muted">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-(--space-xs)">{actions}</div>}
      </header>
      <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="grid gap-(--space-lg)" aria-busy="true" aria-label="Loading">
      <div className="grid gap-(--gap-columns) md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="card h-32" />)}
      </div>
      <div className="card stack">
        <div className="skeleton w-1/3" />
        <div className="skeleton w-2/3" />
        <div className="skeleton w-1/2" />
      </div>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="well stack max-w-xl">
      <p className="font-semibold">{title}</p>
      {children}
    </div>
  );
}
