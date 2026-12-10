import Link from "next/link";
import { Suspense } from "react";

import { HeaderAccount } from "@/components/auth/account-controls";
import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLink } from "@/components/layout/nav-link";
import { siteNav } from "@/lib/navigation";

const navLinkClass =
  "rounded-full px-4 py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase transition-colors hover:bg-muted hover:text-foreground";

/**
 * Floating pill header from design/premium-sports-editorial-homepage and
 * design/explore-facilities. Sticky so it stays reachable on long pages.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 rounded-full border border-border/70 bg-card/95 pr-2.5 pl-6 shadow-[0_8px_30px_rgb(0_0_0/0.04)] backdrop-blur-md">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {/* usePathname suspends while prerendering /facilities/[id]; show plain links until then. */}
          <Suspense
            fallback={siteNav.map((item) => (
              <Link key={item.href} href={item.href} className={navLinkClass}>
                {item.label}
              </Link>
            ))}
          >
            {siteNav.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                exact={item.exact}
                className={navLinkClass}
                activeClassName="bg-foreground text-background hover:bg-foreground hover:text-background"
              >
                {item.label}
              </NavLink>
            ))}
          </Suspense>
        </nav>

        <div className="flex items-center gap-2">
          <HeaderAccount />
          <Suspense fallback={<span aria-hidden className="size-10 md:hidden" />}>
            <MobileNav />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
