import Image from "next/image";

import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

const highlights = [
  { value: "4", label: "Indoor sports" },
  { value: "Pay", label: "After you play", accent: true },
  { value: "1", label: "Place to book" },
];

/** Dark athletic panel from design/login (left column of the auth card). */
export function AuthBrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-surface-dark p-10 text-white lg:col-span-5 lg:flex lg:p-14">
      <Image
        src="/images/auth-panel.jpg"
        alt=""
        fill
        loading="eager"
        // Hidden below lg: 1px makes phones pick the smallest file.
        sizes="(min-width: 1024px) 40vw, 1px"
        className="object-cover opacity-35 mix-blend-luminosity"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-surface-dark/90 via-primary/70 to-surface-dark/95" />

      <div className="relative flex items-center justify-between">
        <Logo tone="light" />
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold tracking-widest uppercase backdrop-blur-md">
          <span aria-hidden className="size-2 rounded-full bg-accent" />
          Islamabad
        </span>
      </div>

      <div className="relative py-10">
        <p className="font-display text-2xl tracking-wider text-accent">
          Your court is waiting
        </p>
        <p className="font-display text-7xl leading-none tracking-wide">
          ArenaBook<span className="text-accent">.</span>
        </p>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
          Discover and book indoor sports venues across Islamabad: cricket
          nets, badminton, table tennis and padel.
        </p>

        <ul className="mt-10 flex items-center gap-6">
          {highlights.map((item, index) => (
            <li key={item.label} className="flex items-center gap-6">
              {index > 0 ? (
                <span aria-hidden className="h-8 w-px bg-white/20" />
              ) : null}
              <p>
                <span
                  className={cn(
                    "block font-display text-3xl leading-tight",
                    item.accent && "text-accent",
                  )}
                >
                  {item.value}
                </span>
                <span className="block text-xs font-bold tracking-[0.08em] text-white/70 uppercase">
                  {item.label}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative text-xs text-white/60">
        Every booking is confirmed by the venue.
      </p>
    </div>
  );
}
