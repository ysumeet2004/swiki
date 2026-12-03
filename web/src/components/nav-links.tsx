"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "./icon";

type NavLinkItem = { href: string; label: string; icon?: IconSvgElement; exact?: boolean; match?: string[] };

function isCurrent(path: string, l: NavLinkItem) {
  if (path === l.href) return true;
  if (!l.exact && path.startsWith(`${l.href}/`)) return true;
  return (l.match ?? []).some((m) => path.startsWith(m));
}

export function NavLinks({ links, className = "nav-link" }: { links: NavLinkItem[]; className?: string }) {
  const path = usePathname();
  return links.map((l) => (
    <Link key={l.href} href={l.href} className={className} aria-current={isCurrent(path, l) ? "page" : undefined}>
      {l.icon && <Icon icon={l.icon} />}
      {l.label}
    </Link>
  ));
}
