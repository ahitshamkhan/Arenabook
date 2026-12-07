import Link from "next/link";

import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  tone?: "dark" | "light";
  className?: string;
};

/** "ARENABOOK" wordmark with the emerald dot, as used across the designs. */
export function Logo({ href = "/", tone = "dark", className }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="ArenaBook home"
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <span
        className={cn(
          "font-display text-3xl leading-none tracking-wide transition-colors",
          tone === "dark"
            ? "text-foreground group-hover:text-primary"
            : "text-white",
        )}
      >
        ArenaBook
      </span>
      <span
        aria-hidden
        className="size-2.5 rounded-full bg-brand-emerald shadow-[0_0_8px_var(--brand-emerald)]"
      />
    </Link>
  );
}
