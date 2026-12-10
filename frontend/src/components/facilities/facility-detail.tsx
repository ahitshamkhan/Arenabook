"use client";

// Client component: renders inside FacilityLoader, which loads in the browser.

import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, MapPin, Phone } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { AdminBookingNote } from "@/components/booking/admin-booking-note";
import { FacilityLoader } from "@/components/facilities/facility-loader";
import { SportPhoto } from "@/components/facilities/sport-photo";
import { EmptyState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { DAY_NAMES, SPORT_LABELS } from "@/lib/api/labels";
import type { Court, Facility } from "@/lib/api/models";
import { bookHref } from "@/lib/booking-url";
import { describeDay, normalizeWeek } from "@/lib/hours";
import { formatMoney } from "@/lib/money";
import { dayOfWeekOf, todayLocal } from "@/lib/time";
import { cn } from "@/lib/utils";

export function FacilityDetail() {
  return <FacilityLoader>{(facility) => <Detail facility={facility} />}</FacilityLoader>;
}

function Detail({ facility: f }: { facility: Facility }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/facilities"
          className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Explore Facilities
        </Link>
        <Hero facility={f} />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section id="courts" aria-labelledby="courts-heading" className="scroll-mt-28">
          <h2 id="courts-heading" className="mb-5 font-display text-4xl leading-none tracking-wide uppercase">
            Courts &amp; rates
          </h2>
          {f.courts.length === 0 ? (
            <EmptyState title="No courts available" description="This venue has no bookable courts right now." />
          ) : (
            <>
              {isAdmin ? <AdminBookingNote className="mb-5" /> : null}
              <ul className="grid gap-5 sm:grid-cols-2">
                {f.courts.map((court) => (
                  <li key={court.id}>
                    <CourtCard facilityId={f.id} court={court} canBook={!isAdmin} />
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted-foreground">
                Weekend rates apply from Saturday 00:00 to Monday 00:00, Islamabad time.
              </p>
            </>
          )}
        </section>
        <OpeningHours facility={f} />
      </div>
    </div>
  );
}

function Hero({ facility: f }: { facility: Facility }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-surface-dark px-6 py-10 text-white shadow-lg sm:px-12 sm:py-14">
      <div aria-hidden className="absolute inset-0 opacity-25">
        <SportPhoto sports={f.sports} sizes="(min-width: 1440px) 1376px, 100vw" />
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-surface-dark via-surface-dark/85 to-transparent" />
      <div className="relative max-w-2xl">
        <ul className="mb-4 flex flex-wrap gap-2">
          {f.sports.map((s) => (
            <li
              key={s}
              className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold tracking-[0.08em] text-accent uppercase"
            >
              {SPORT_LABELS[s]}
            </li>
          ))}
        </ul>
        <h1 className="font-display text-5xl leading-none tracking-wide break-words uppercase sm:text-7xl">{f.name}</h1>
        {f.description ? <p className="mt-4 text-base leading-relaxed text-white/80">{f.description}</p> : null}
        <dl className="mt-6 flex flex-col gap-2 text-sm">
          <div className="flex items-start gap-2.5">
            <dt>
              <MapPin className="mt-0.5 size-4 text-accent" aria-hidden />
              <span className="sr-only">Address</span>
            </dt>
            <dd>
              {f.address}
              <span className="block text-white/70">
                {f.area}, {f.city}
              </span>
            </dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt>
              <Phone className="size-4 text-accent" aria-hidden />
              <span className="sr-only">Phone</span>
            </dt>
            <dd>
              <a href={`tel:${f.phone}`} className="inline-flex min-h-11 items-center font-semibold hover:underline">
                {f.phone}
              </a>
            </dd>
          </div>
        </dl>
        {f.courts.length ? (
          <a
            href="#courts"
            className={buttonVariants({ size: "lg", className: "mt-6 bg-brand-teal hover:bg-primary" })}
          >
            See courts &amp; rates
            <ArrowRight aria-hidden />
          </a>
        ) : null}
      </div>
    </section>
  );
}

function CourtCard({ facilityId, court, canBook }: { facilityId: string; court: Court; canBook: boolean }) {
  const priced = court.normal_rate && court.weekend_rate;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="relative h-32 bg-foreground">
        <SportPhoto sports={[court.sport_code]} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-bold tracking-[0.08em] text-primary uppercase">{SPORT_LABELS[court.sport_code]}</p>
        <h3 className="mt-1 font-display text-3xl leading-none tracking-wide uppercase">{court.name}</h3>
        <dl className="my-5 grid grid-cols-2 gap-3 text-sm">
          <Rate label="Normal" value={court.normal_rate ? formatMoney(court.normal_rate) : null} />
          <Rate label="Weekend" value={court.weekend_rate ? formatMoney(court.weekend_rate) : null} />
        </dl>
        {!canBook ? null : priced ? (
          <Link
            href={bookHref(facilityId, { court: court.id })}
            aria-label={`Book a court: ${court.name}`}
            className={buttonVariants({ className: "mt-auto h-11 w-full" })}
          >
            Book a court
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <p className="mt-auto text-sm text-muted-foreground">Not open for booking yet.</p>
        )}
      </div>
    </article>
  );
}

function Rate({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2.5">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="font-bold">
        {value ?? "Not set"}
        {value ? <span className="text-xs font-normal text-muted-foreground"> /hr</span> : null}
      </dd>
    </div>
  );
}

function OpeningHours({ facility }: { facility: Facility }) {
  const today = dayOfWeekOf(todayLocal());
  return (
    <section aria-labelledby="hours-heading" className="rounded-2xl border bg-card p-6 shadow-sm">
      <h2
        id="hours-heading"
        className="flex items-center justify-between font-display text-3xl leading-none tracking-wide uppercase"
      >
        Opening hours
        <Clock className="size-5 text-primary" aria-hidden />
      </h2>
      <table className="mt-5 w-full text-sm">
        <caption className="sr-only">Opening hours by day, Islamabad time</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Hours</th>
          </tr>
        </thead>
        <tbody>
          {normalizeWeek(facility.hours).map((day) => {
            const isToday = day.day_of_week === today;
            return (
              <tr key={day.day_of_week} className={cn(isToday && "bg-brand-mint/50 font-semibold text-primary")}>
                <th scope="row" className="rounded-l-lg py-2 pl-3 text-left font-[inherit]">
                  {DAY_NAMES[day.day_of_week]}
                  {isToday ? " (today)" : ""}
                </th>
                <td className={cn("rounded-r-lg py-2 pr-3 text-right", day.is_closed && "text-muted-foreground")}>
                  {describeDay(day)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 text-xs text-muted-foreground">
        Islamabad time. Some courts may keep shorter hours; the booking page shows each court&apos;s real slots.
      </p>
    </section>
  );
}
