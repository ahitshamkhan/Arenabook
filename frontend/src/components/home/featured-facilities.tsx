import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { FeaturedGrid } from "@/components/home/featured-grid";

export function FeaturedFacilities() {
  return (
    <section aria-labelledby="featured-heading" className="border-t py-16">
      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-widest text-primary uppercase">
            Venues in Islamabad
          </p>
          <h2
            id="featured-heading"
            className="mt-1 font-display text-5xl tracking-wide sm:text-6xl"
          >
            Discover{" "}
            <span className="text-muted-foreground/50">places to play.</span>
          </h2>
        </div>
        <Link
          href="/facilities"
          className="inline-flex items-center gap-1.5 self-start border-b border-foreground pb-0.5 text-xs font-bold tracking-wider uppercase transition-colors hover:border-primary hover:text-primary sm:self-auto"
        >
          View all facilities
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <FeaturedGrid />
    </section>
  );
}
