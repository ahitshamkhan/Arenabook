"use client";

// Client component: reads the selection from the URL. Placeholder only:
// step 4 (feature 10) adds the price review and POST /bookings.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarX2 } from "lucide-react";

import { FacilityLoader } from "@/components/facilities/facility-loader";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Facility } from "@/lib/api/models";
import { bookHref, DURATIONS } from "@/lib/booking-url";
import { openingDateOf } from "@/lib/hours";
import { formatLocalDate, formatLocalTime, parseUtcInstant, toIsoUtc, toLocalParts } from "@/lib/time";

export function ReviewPlaceholder() {
  return <FacilityLoader>{(facility) => <Review facility={facility} />}</FacilityLoader>;
}

function Review({ facility }: { facility: Facility }) {
  const params = useSearchParams();
  const court = facility.courts.find((c) => c.id === params.get("court"));
  const start = parseUtcInstant(params.get("start"));
  const end = parseUtcInstant(params.get("end"));
  const duration = start && end ? DURATIONS.find((d) => d === (end.getTime() - start.getTime()) / 60_000) : undefined;

  if (!court || !start || !end || !duration) {
    return (
      <EmptyState
        icon={CalendarX2}
        title="Pick a slot first"
        description="This link doesn't contain a complete court and time selection."
        action={
          <Link href={bookHref(facility.id, { court: court?.id })} className={buttonVariants()}>
            Choose a slot
          </Link>
        }
      />
    );
  }

  const rows = [
    ["Venue", `${facility.name}, ${facility.area}`],
    ["Court", `${court.name} (${SPORT_LABELS[court.sport_code]})`],
    ["Date", formatLocalDate(toLocalParts(start).date)],
    ["Time", `${formatLocalTime(start)} – ${formatLocalTime(end)} (${duration} min)`],
  ];
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Step 2 of 3"
        title={
          <>
            <Muted>Review</Muted> your request
          </>
        }
        description="Booking requests open in the next release step. Nothing has been booked or held yet."
      />
      <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <dl className="divide-y">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:justify-between">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Link
        href={bookHref(facility.id, {
          court: court.id,
          duration,
          date: openingDateOf(facility.hours, start),
          start: toIsoUtc(start),
        })}
        className={buttonVariants({ variant: "outline", size: "lg", className: "w-full sm:w-fit" })}
      >
        Change slot
      </Link>
    </div>
  );
}
