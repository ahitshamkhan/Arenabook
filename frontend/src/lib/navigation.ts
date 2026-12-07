import {
  CalendarDays,
  Clock,
  Building2,
  LayoutGrid,
  Tag,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  /** Only highlight on an exact match (for index routes like "/" and "/admin"). */
  exact?: boolean;
};

export type AdminNavItem = NavItem & { icon: LucideIcon };

export const siteNav: NavItem[] = [
  { label: "Home", href: "/", exact: true },
  { label: "Explore Facilities", href: "/facilities" },
  { label: "My Bookings", href: "/bookings" },
];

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
