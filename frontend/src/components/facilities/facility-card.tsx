import Link from "next/link";
import { MapPin } from "lucide-react";

import { SportPhoto } from "@/components/facilities/sport-photo";
import { buttonVariants } from "@/components/ui/button";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { FacilityCard as FacilityCardData } from "@/lib/api/models";
import { formatMoney } from "@/lib/money";

/** Public venue card from design/explore-facilities. Shared by Explore and the homepage. */
export function FacilityCard({ facility: f }: { facility: FacilityCardData }) {
  const href = `/facilities/${f.id}`;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow focus-within:ring-3 focus-within:ring-ring/50 hover:shadow-md">
      <div className="relative h-52 overflow-hidden bg-foreground">
        <SportPhoto sports={f.sports} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        <span className="absolute top-4 right-4 rounded-full bg-foreground/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
          {f.court_count} {f.court_count === 1 ? "court" : "courts"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <ul className="mb-2.5 flex flex-wrap gap-1.5">
          {f.sports.map((sport) => (
            <li
              key={sport}
              className="rounded-md border bg-background px-2.5 py-1 text-xs font-semibold tracking-wider uppercase"
            >
              {SPORT_LABELS[sport]}
            </li>
          ))}
        </ul>
        <h3 className="font-display text-3xl leading-none tracking-wide transition-colors group-hover:text-primary">
          {/* Stretched link: the whole card is clickable, with one link for screen readers. */}
          <Link href={href} className="outline-none after:absolute after:inset-0">
            {f.name}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          {f.area}, {f.city}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-6">
          <p className="text-sm text-muted-foreground">
            {f.starting_rate ? (
              <>
                from{" "}
                <span className="text-base font-bold text-foreground">{formatMoney(f.starting_rate)}</span>
                /hr
              </>
            ) : (
              "Rates not set"
            )}
          </p>
          <span aria-hidden className={buttonVariants({ variant: "dark", size: "sm" })}>
            View Details
          </span>
        </div>
      </div>
    </article>
  );
}

/** Card-shaped loading placeholders. */
export function FacilityCardSkeletons({ count }: { count: number }) {
  return (
    <div role="status" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Loading facilities…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden className="overflow-hidden rounded-2xl border bg-card">
          <div className="h-52 animate-pulse bg-muted" />
          <div className="space-y-4 p-6">
            <div className="h-5 w-1/3 animate-pulse rounded-full bg-muted" />
            <div className="h-7 w-3/4 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded-full bg-muted" />
            <div className="h-9 w-full animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
