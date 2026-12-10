import {
  CalendarDays,
  Clock,
  Building2,
  LayoutGrid,
  Tag,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/lib/api/models";

export type NavItem = {
  label: string;
  href: string;
  /** Only highlight on an exact match (for index routes like "/" and "/admin"). */
  exact?: boolean;
};

export type AdminNavItem = NavItem & { icon: LucideIcon };

type Viewer = { role: Role } | null;

const EXPLORE: NavItem = { label: "Explore Facilities", href: "/facilities" };
const MY_BOOKINGS: NavItem = { label: "My Bookings", href: "/bookings" };
const DASHBOARD: NavItem = { label: "Dashboard", href: "/dashboard" };
const ADMIN_AREA: NavItem = { label: "Admin Area", href: "/admin" };

/** Header and mobile menu links. Admins can't book, so they get the admin area instead. Pure. */
export function siteNavFor(user: Viewer): NavItem[] {
  if (!user) return [{ label: "Home", href: "/", exact: true }, EXPLORE, MY_BOOKINGS];
  return user.role === "ADMIN" ? [EXPLORE, ADMIN_AREA] : [EXPLORE, MY_BOOKINGS, DASHBOARD];
}

/** Footer links. "unknown" while the session is loading: no Login link that might be wrong. Pure. */
export function footerNavFor(user: Viewer | "unknown"): NavItem[] {
  const base = [EXPLORE, { label: "How It Works", href: "/#how-it-works" }];
  if (user === "unknown") return base;
  if (!user) return [...base, MY_BOOKINGS, { label: "Login", href: "/login" }];
  return user.role === "ADMIN" ? [...base, ADMIN_AREA] : [...base, MY_BOOKINGS, DASHBOARD];
}

export const adminNav: AdminNavItem[] = [
  { label: "Overview", href: "/admin", icon: LayoutGrid, exact: true },
  { label: "Facilities", href: "/admin/facilities", icon: Building2 },
  { label: "Bookings", href: "/admin/bookings", icon: CalendarDays },
  { label: "Schedule", href: "/admin/schedule", icon: Clock },
  { label: "Pricing", href: "/admin/pricing", icon: Tag },
];

export function isActivePath(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
