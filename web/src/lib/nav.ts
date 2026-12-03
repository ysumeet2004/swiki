import {
  Calendar03Icon,
  Clock01Icon,
  CreditCardIcon,
  DashboardSquare01Icon,
  FileScanIcon,
  Files01Icon,
  Money03Icon,
  Settings01Icon,
  StarIcon,
  UserCheck01Icon,
  UserSearch01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { Role } from "./session";

export type NavItem = {
  href: string;
  label: string;
  icon: IconSvgElement;
  /** Only the exact path is current, not its sub-paths. */
  exact?: boolean;
  /** Extra path prefixes that should mark this item as the current page. */
  match?: string[];
};
export type NavGroup = { label: string; items: NavItem[] };

/**
 * Each role sees only its own menu. Pages enforce the same split with requireUser(roles),
 * so hiding a link is never the only thing standing between a role and a page.
 */
export const NAV: Record<Role, NavGroup[]> = {
  STUDENT: [
    {
      label: "Prepare",
      items: [
        { href: "/dashboard", label: "Overview", icon: DashboardSquare01Icon },
        { href: "/resume", label: "Scan a resume", icon: FileScanIcon, exact: true },
        { href: "/resumes", label: "My resumes", icon: Files01Icon, match: ["/resume/"] },
      ],
    },
    {
      label: "Practise",
      items: [
        { href: "/experts", label: "Find an expert", icon: UserSearch01Icon },
        { href: "/sessions", label: "My sessions", icon: Calendar03Icon, match: ["/bookings/"] },
        { href: "/payments", label: "Payments", icon: CreditCardIcon },
      ],
    },
    {
      label: "Account",
      items: [{ href: "/settings", label: "Profile", icon: Settings01Icon }],
    },
  ],
  EXPERT: [
    {
      label: "Coaching",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: DashboardSquare01Icon },
        { href: "/sessions", label: "Sessions", icon: Calendar03Icon },
        { href: "/availability", label: "Availability", icon: Clock01Icon },
      ],
    },
    {
      label: "Business",
      items: [
        { href: "/earnings", label: "Earnings", icon: Money03Icon },
        { href: "/reviews", label: "Reviews", icon: StarIcon },
        { href: "/settings", label: "Pricing and profile", icon: Settings01Icon, match: ["/experts/"] },
      ],
    },
  ],
  ADMIN: [
    {
      label: "Admin",
      items: [{ href: "/dashboard", label: "Expert applications", icon: UserCheck01Icon }],
    },
  ],
};

export const ROLE_LABEL: Record<Role, string> = { STUDENT: "Student", EXPERT: "Expert", ADMIN: "Admin" };
