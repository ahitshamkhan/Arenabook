import Link from "next/link";

import { Logo } from "@/components/layout/logo";

const footerLinks = [
  { label: "Explore Facilities", href: "/facilities" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "My Bookings", href: "/bookings" },
  { label: "Login", href: "/login" },
];

/** Dark footer band with the "LET'S PLAY." watermark (all public designs). */
export function SiteFooter() {
  return (
    <footer className="relative mt-16 overflow-hidden bg-foreground pt-16 pb-12 text-white">
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <p
          aria-hidden
          className="pointer-events-none -mb-6 font-display text-7xl leading-none tracking-wider whitespace-nowrap text-white/[0.06] select-none sm:-mb-12 sm:text-9xl lg:text-[160px]"
        >
          LET&apos;S PLAY.
        </p>

        <div className="flex flex-col items-start justify-between gap-8 border-t border-white/10 pt-8 md:flex-row md:items-center">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              Islamabad&apos;s indoor sports discovery and court booking
              platform. Find your arena, reserve your slot, and step on the
              court.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold tracking-wider text-white/70 uppercase"
          >
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-brand-emerald"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-6 text-xs text-white/50 sm:flex-row">
          {/* Static year: new Date() in a prerendered server component is
              flagged by cacheComponents. */}
          <p>© 2026 ArenaBook. All rights reserved.</p>
          <p className="flex items-center gap-2">
            Built for players in Islamabad
            <span aria-hidden className="size-1 rounded-full bg-brand-emerald" />
          </p>
        </div>
      </div>
    </footer>
  );
}
