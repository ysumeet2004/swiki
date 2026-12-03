import Link from "next/link";
import { Logout01Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { connection } from "next/server";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { NAV, ROLE_LABEL } from "@/lib/nav";
import { logout } from "@/app/actions/auth";
import { Icon } from "./icon";
import { NavLinks } from "./nav-links";
import { SiteFooter } from "./site-footer";

/** Marketing links for visitors who are not signed in. Signed-in users get their role's sidebar instead. */
const PUBLIC_LINKS = [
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

/** The top bar for visitors, or the sidebar for a signed-in user. Rendered as a direct child of <body>. */
export async function SiteNav() {
  await connection();
  const user = await getCurrentUser();
  return user ? <Sidebar user={user} /> : <PublicNav />;
}

/** The footer is marketing; the signed-in app has no footer. */
export async function PublicFooter() {
  await connection();
  return (await getCurrentUser()) ? null : <SiteFooter />;
}

function PublicNav() {
  const actions = (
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
          <NavLinks links={PUBLIC_LINKS} />
        </div>
        <div className="hidden items-center gap-(--space-xs) min-[60rem]:flex">{actions}</div>
        <details className="relative min-[60rem]:hidden">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">
            <Icon icon={Menu01Icon} />
            Menu
          </summary>
          <div className="card absolute right-0 mt-(--space-xs) grid w-64 gap-(--space-2xs) p-(--space-md)">
            <NavLinks links={PUBLIC_LINKS} />
            <hr className="rule my-(--space-xs)" />
            <div className="flex flex-wrap gap-(--space-xs)">{actions}</div>
          </div>
        </details>
      </nav>
    </header>
  );
}

function Sidebar({ user }: { user: CurrentUser }) {
  const groups = NAV[user.role];
  const menu = (
    <>
      {groups.map((g) => (
        <div key={g.label} className="grid gap-(--space-3xs)">
          <p className="sidebar-heading">{g.label}</p>
          <NavLinks links={g.items} className="sidebar-link" />
        </div>
      ))}
    </>
  );
  const account = (
    <div className="grid gap-(--space-sm) border-t border-(--color-rule) pt-(--space-md)">
      <div className="min-w-0">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="truncate text-xs text-muted">{user.email}</p>
      </div>
      <form action={logout}>
        <button type="submit" className="sidebar-link w-full">
          <Icon icon={Logout01Icon} />
          Log out
        </button>
      </form>
    </div>
  );
  const brand = (
    <div className="flex items-center gap-(--space-xs)">
      <Link href="/dashboard" aria-label="Swiki dashboard" className="font-display text-xl font-bold text-ink no-underline">
        swiki
      </Link>
      <span className="badge">{ROLE_LABEL[user.role]}</span>
    </div>
  );

  return (
    <aside className="sidebar" aria-label={`${ROLE_LABEL[user.role]} menu`}>
      {/* Wide screens: a fixed column. */}
      <div className="hidden h-full flex-col gap-(--space-lg) p-(--space-lg) min-[60rem]:flex">
        {brand}
        <nav aria-label="Primary" className="grid flex-1 content-start gap-(--space-lg)">{menu}</nav>
        {account}
      </div>
      {/* Narrow screens: a top bar whose menu opens the same links. */}
      <div className="flex min-h-16 items-center justify-between gap-(--space-md) px-(--gutter) min-[60rem]:hidden">
        {brand}
        <details className="relative">
          <summary className="btn btn-sm list-none [&::-webkit-details-marker]:hidden">
            <Icon icon={Menu01Icon} />
            Menu
          </summary>
          <div className="card absolute right-0 mt-(--space-xs) grid w-72 gap-(--space-lg) p-(--space-md)">
            <nav aria-label="Primary" className="grid gap-(--space-lg)">{menu}</nav>
            {account}
          </div>
        </details>
      </div>
    </aside>
  );
}
