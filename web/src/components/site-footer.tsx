import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-(--space-3xl) bg-ink text-on-ink">
      <div className="page grid gap-(--space-lg) py-(--space-2xl) md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="stack">
          <p className="font-display text-3xl font-bold text-on-ink">swiki</p>
          <p className="max-w-[44ch] text-sm text-on-ink/80">
            Resume scores and mock interviews for students heading into placements, in India and beyond.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-(--space-lg) gap-y-(--space-xs) text-sm">
          <li><Link className="text-on-ink" href="/resume">Score my resume</Link></li>
          <li><Link className="text-on-ink" href="/experts">Find an expert</Link></li>
          <li><Link className="text-on-ink" href="/become-expert">Coach on Swiki</Link></li>
          <li><Link className="text-on-ink" href="/login">Log in</Link></li>
        </ul>
        <p data-credits className="text-xs text-on-ink/70 md:col-span-2">
          Photograph: <a className="text-on-ink" href="https://commons.wikimedia.org/wiki/File:CM_Deep_Ellum_12122018-28_(1).jpg">Thecommondesk</a>, CC BY-SA 4.0, via Wikimedia Commons.
        </p>
      </div>
    </footer>
  );
}
