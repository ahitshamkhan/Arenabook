"use client";

// Client component: which links show depends on the signed-in user, who is
// only known in the browser (AuthProvider).

import Link from "next/link";

import { useAuth } from "@/components/auth/auth-provider";
import { NavLink } from "@/components/layout/nav-link";
import { footerNavFor, siteNavFor } from "@/lib/navigation";

const linkClass =
  "rounded-full px-4 py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring";

/** Desktop header links. `highlight` needs usePathname, so the Suspense fallback goes without it. */
export function SiteNavLinks({ highlight = true }: { highlight?: boolean }) {
  const { user } = useAuth();
  return siteNavFor(user).map((item) =>
    highlight ? (
      <NavLink
        key={item.href}
        href={item.href}
        exact={item.exact}
        className={linkClass}
        activeClassName="bg-foreground text-background hover:bg-foreground hover:text-background"
      >
        {item.label}
      </NavLink>
    ) : (
      <Link key={item.href} href={item.href} className={linkClass}>
        {item.label}
      </Link>
    ),
  );
}

/** Footer links. The last one is Login only once we know nobody is signed in. */
export function FooterNavLinks() {
  const { status, user } = useAuth();
  return footerNavFor(status === "loading" ? "unknown" : user).map((link) => (
    <Link key={link.href} href={link.href} className="transition-colors hover:text-brand-emerald">
      {link.label}
    </Link>
  ));
}
