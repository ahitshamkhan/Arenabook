import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function Hero() {
  return (
    <section aria-label="Introduction" className="relative">
      <div className="relative h-[560px] overflow-hidden rounded-3xl border border-border/50 bg-foreground shadow-xl sm:h-[620px] lg:h-[660px]">
        <Image
          src="/images/badminton-court.jpg"
          alt="Badminton racket and shuttlecock on an indoor court"
          fill
          preload
          sizes="(min-width: 1440px) 1376px, 100vw"
          className="object-cover brightness-[0.78] contrast-[1.08]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/95 via-foreground/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/30 to-transparent" />

        <p className="absolute top-6 right-6 z-10 hidden items-center gap-2 rounded-full border border-white/15 bg-foreground/60 px-4 py-1.5 text-xs tracking-wider text-white backdrop-blur-md sm:flex">
          <MapPin className="size-3.5 text-brand-emerald" aria-hidden />
          ISLAMABAD, PAKISTAN
        </p>

        <div className="absolute inset-x-6 bottom-10 z-10 max-w-2xl sm:bottom-14 sm:left-12 lg:left-14">
          <p className="mb-3 inline-block rounded-md border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold tracking-[0.25em] text-brand-mint uppercase backdrop-blur">
            Indoor sports venues & court booking
          </p>
          <h1 className="font-display text-6xl leading-[0.88] tracking-tight text-white sm:text-7xl lg:text-8xl">
            Find your court.
            <br />
            <span className="text-white/80">Own the game.</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
            Discover and book indoor cricket nets, badminton courts, table
            tennis clubs and padel courts across Islamabad.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/facilities"
              className={buttonVariants({
                size: "lg",
                className: "group bg-brand-teal shadow-lg hover:bg-primary",
              })}
            >
              Explore Facilities
              <ArrowRight
                className="transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
            <Link
              href="#sports"
              className={buttonVariants({
                size: "lg",
                variant: "outline",
                className:
                  "border-white/25 bg-white/15 font-medium text-white backdrop-blur hover:bg-white/25 hover:text-white",
              })}
            >
              Browse Sports
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
