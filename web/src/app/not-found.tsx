import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page grid min-h-[60vh] place-content-center gap-(--space-md) py-(--space-3xl) text-center">
      <h1 className="text-(length:--text-display-s)">We could not find that page</h1>
      <p className="mx-auto max-w-[44ch] text-ink-2">The link may be old, or the report or booking may have been removed.</p>
      <div className="flex flex-wrap justify-center gap-(--space-sm)">
        <Link href="/" className="btn btn-primary">Go home</Link>
        <Link href="/experts" className="btn">Browse experts</Link>
      </div>
    </div>
  );
}
