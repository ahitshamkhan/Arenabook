import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { sports } from "@/lib/sports";

export function SportCategories() {
  return (
    <section
      id="sports"
      aria-labelledby="sports-heading"
      className="scroll-mt-28 border-t py-12"
    >
      <div className="mb-10 max-w-2xl">
        <h2
          id="sports-heading"
          className="font-display text-5xl tracking-wide sm:text-6xl"
        >
          <span className="text-muted-foreground/50">Explore</span> your sport.
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Indoor venues for serious training and casual matches across
          Islamabad.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {sports.map((sport) => (
          <li key={sport.slug}>
            <Link
              href={`/facilities?sport=${sport.slug}`}
              className="group relative flex h-80 flex-col justify-end overflow-hidden rounded-2xl bg-foreground p-6 shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:h-[440px]"
            >
              {sport.image ? (
                <Image
                  src={sport.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover brightness-[0.82] transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                // No photo for padel yet: neutral brand gradient placeholder.
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-br from-brand-teal via-surface-dark to-foreground"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/30 to-transparent" />

              <div className="relative flex items-end justify-between gap-3">
                <div>
                  <span className="mb-1 block text-xs font-semibold tracking-wider text-brand-mint uppercase">
                    {sport.tagline}
                  </span>
                  <h3 className="font-display text-4xl tracking-wide text-white">
                    {sport.name}
                  </h3>
                </div>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-foreground shadow-md transition-colors group-hover:bg-brand-teal group-hover:text-white">
                  <ArrowUpRight className="size-4" aria-hidden />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
