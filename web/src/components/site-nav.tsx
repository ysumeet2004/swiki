import Link from "next/link";
import { Menu01Icon } from "@hugeicons/core-free-icons";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Icon } from "./icon";
import { NavLinks } from "./nav-links";

const LINKS = [
  { href: "/resume", label: "Resume score" },
  { href: "/experts", label: "Experts" },
  { href: "/become-expert", label: "For experts" },
];

export function NavFallback() {
  return (
    <header className="sticky top-0 z-(--z-sticky-nav) border-b border-(--color-rule) bg-paper">
      <div className="page flex min-h-16 items-center">
        <span className="font-display text-xl font-bold text-ink">swiki</span>
      </div>
    </header>
  );
}

export async function SiteNav() {
  await connection();
  const user = await getCurrentUser();
  const actions = user ? (
    <>
      <Link href="/dashboard" className="btn btn-sm">Dashboard</Link>
      <form action={logout}>
        <button type="submit" className="btn btn-quiet btn-sm">Log out</button>
      </form>
    </>
  ) : (
    <>
      <Link href="/login" className="btn btn-quiet btn-sm">Log in</Link>
      <Link href="/signup" className="btn btn-sm">Sign up free</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-(--z-sticky-nav) border-b border-(--color-rule) bg-paper/95 backdrop-blur-[2px]">
      <nav aria-label="Primary" className="page flex min-h-16 items-center justify-between gap-(--space-md)">
        <Link href="/" aria-label="Swiki home" className="font-display text-xl font-bold text-ink no-underline">
          swiki
        </Link>
        <div className="hidden items-center gap-(--space-2xs) rounded-(--radius-pill) border-(length:--border-width) border-ink bg-paper-2 p-(--space-2xs) min-[60rem]:flex">
          <NavLinks links={LINKS} />
        </div>
        <div className="hidden items-center gap-(--space-xs) min-[60rem]:flex">{actions}</div>
        <details className="relative min-[60rem]:hidden">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">
            <Icon icon={Menu01Icon} />
            Menu
          </summary>
          <div className="card absolute right-0 mt-(--space-xs) grid w-64 gap-(--space-2xs) p-(--space-md)">
            <NavLinks links={LINKS} />
            <hr className="rule my-(--space-xs)" />
            <div className="flex flex-wrap gap-(--space-xs)">{actions}</div>
          </div>
        </details>
      </nav>
    </header>
  );
}
