import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

/**
 * SAMPLE DATA from the Stitch design. These venues are illustrative only;
 * replace with the facilities API in feature 7 (discovery).
 */
const sampleFacilities = [
  {
    name: "SmashZone Sports Complex",
    area: "Sector E-11, Islamabad",
    sports: ["Badminton", "Table Tennis"],
    fromPrice: "PKR 1,400",
    image: "/images/badminton-court.jpg",
  },
  {
    name: "CricArena Indoor Nets",
    area: "Chak Shahzad, Islamabad",
    sports: ["Indoor Cricket"],
    fromPrice: "PKR 2,500",
    image: "/images/cricket-nets.jpg",
  },
  {
    name: "SpinMaster TT & Badminton",
    area: "Sector I-8, Islamabad",
    sports: ["Table Tennis", "Badminton"],
    fromPrice: "PKR 900",
    image: "/images/multi-sport-hall.jpg",
  },
];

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

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
        {sampleFacilities.map((facility) => (
          <li
            key={facility.name}
            className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="relative h-56 overflow-hidden bg-foreground">
              <Image
                src={facility.image}
                alt=""
                fill
                sizes="(min-width: 768px) 33vw, 100vw"
                className="object-cover"
              />
              <span className="absolute top-4 right-4 rounded-full bg-foreground/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                Verified Venue
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6">
              <div>
                <ul className="mb-2.5 flex flex-wrap gap-1.5">
                  {facility.sports.map((sport) => (
                    <li
                      key={sport}
                      className="rounded-md border bg-background px-2.5 py-1 text-xs font-semibold tracking-wider uppercase"
                    >
                      {sport}
                    </li>
                  ))}
                </ul>
                <h3 className="font-display text-3xl tracking-wide transition-colors group-hover:text-primary">
                  {facility.name}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5" aria-hidden />
                  {facility.area}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t pt-4">
                <div>
                  <span className="block text-xs font-bold text-muted-foreground uppercase">
                    Starting rate
                  </span>
                  <span className="font-bold">
                    {facility.fromPrice}
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      / hr
                    </span>
                  </span>
                </div>
                <Link
                  href="/facilities"
                  className={buttonVariants({ variant: "dark", size: "sm" })}
                >
                  View Details
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
