"use client";

// Client component: the selection (court, date, duration, slot) lives in the
// URL, and every control updates it.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, Check } from "lucide-react";

import { QuoteSummary } from "@/components/booking/quote-summary";
import { SlotGrid } from "@/components/booking/slot-grid";
import { FacilityLoader } from "@/components/facilities/facility-loader";
import { FormNotice } from "@/components/forms/form-parts";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court, Facility, LocalDate } from "@/lib/api/models";
import { bookHref, bookingDates, DURATIONS, endOf, readSelection, type Selection } from "@/lib/booking-url";
import { formatMoney } from "@/lib/money";
import { formatLocalDate, formatLocalTime, todayLocal } from "@/lib/time";
import { cn } from "@/lib/utils";

export function SlotPicker() {
  return <FacilityLoader>{(facility) => <Picker facility={facility} />}</FacilityLoader>;
}

function Picker({ facility }: { facility: Facility }) {
  const params = useSearchParams();
  const router = useRouter();
  const [today] = useState(() => todayLocal());
  const [notice, setNotice] = useState("");
  // Part of the grid's key: bumping it reloads availability.
  const [gridVersion, setGridVersion] = useState(0);

  const courts = facility.courts.filter((c) => c.normal_rate && c.weekend_rate);
  const fromUrl = readSelection(params, today);
  const requested = courts.find((c) => c.id === fromUrl.court);
  const court: Court | undefined = requested ?? courts[0];
  const selection: Selection = {
    ...fromUrl,
    court: court?.id ?? null,
    // A slot chosen for a court we can't find doesn't carry over to another court.
    start: requested ? fromUrl.start : null,
  };

  function update(patch: Partial<Selection>) {
    setNotice("");
    router.replace(bookHref(facility.id, { ...selection, ...patch }), { scroll: false });
  }

  function onUnavailable(message: string) {
    setNotice(message);
    setGridVersion((v) => v + 1);
    router.replace(bookHref(facility.id, { ...selection, start: null }), { scroll: false });
  }

  const back = (
    <Link
      href={`/facilities/${facility.id}`}
      className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Back to {facility.name}
    </Link>
  );

  if (!court) {
    return (
      <div className="flex flex-col gap-6">
        {back}
        <EmptyState
          title="No courts to book"
          description="This venue has no bookable courts right now."
          action={
            <Link href="/facilities" className={buttonVariants()}>
              Explore other facilities
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        {back}
        <PageHeader
          eyebrow={facility.name}
          title={
            <>
              <Muted>Select</Muted> court &amp; time slot
            </>
          }
          description="Pick a court, a day and a session length, then choose a free slot. All times are Islamabad time."
        />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-8">
          <Panel title="Choose a court">
            <div role="group" aria-label="Court" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {courts.map((c) => (
                <CourtOption
                  key={c.id}
                  court={c}
                  selected={c.id === court.id}
                  onSelect={() => update({ court: c.id, start: null })}
                />
              ))}
            </div>
          </Panel>

          <Panel title="Date & time">
            <DatePicker
              dates={bookingDates(today)}
              today={today}
              value={selection.date}
              onChange={(date) => update({ date, start: null })}
            />
            <div role="group" aria-label="Session length" className="my-6 flex flex-wrap gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={d === selection.duration}
                  onClick={() => update({ duration: d, start: null })}
                  className={cn(optionClass(d === selection.duration), "min-h-11 rounded-full px-5 text-sm font-semibold")}
                >
                  {d} min
                </button>
              ))}
            </div>
            {notice ? (
              <FormNotice tone="error" className="mb-6">
                <p>{notice}</p>
              </FormNotice>
            ) : null}
            <SlotGrid
              key={`${court.id}:${selection.date}:${selection.duration}:${gridVersion}`}
              courtId={court.id}
              date={selection.date}
              duration={selection.duration}
              selected={selection.start}
              onSelect={(slot) => update({ start: slot.start_at })}
            />
          </Panel>

          {selection.start ? (
            // Small screens: the price card is below the grid, so offer a jump to it.
            <a
              href="#summary"
              className="sticky bottom-16 z-30 flex min-h-12 items-center justify-between gap-3 rounded-full bg-foreground px-5 text-sm font-semibold text-background shadow-lg lg:hidden"
            >
              <span>
                {formatLocalTime(selection.start)} – {formatLocalTime(endOf(selection.start, selection.duration))}
              </span>
              <span className="inline-flex items-center gap-1.5">
                See price
                <ArrowDown className="size-4" aria-hidden />
              </span>
            </a>
          ) : null}
        </div>

        <QuoteSummary facility={facility} court={court} selection={selection} onUnavailable={onUnavailable} />
      </div>
    </div>
  );
}

function optionClass(selected: boolean) {
  return cn(
    "border transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    selected ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm sm:p-8">
      <h2 className="mb-5 font-display text-3xl leading-none tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  );
}

function CourtOption({ court, selected, onSelect }: { court: Court; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "relative rounded-2xl border-2 p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected ? "border-primary bg-brand-mint/30" : "border-transparent bg-muted hover:border-primary/30",
      )}
    >
      {selected ? (
        <span className="absolute top-4 right-4 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3.5" aria-hidden />
        </span>
      ) : null}
      <span className="block pr-8 text-xs font-bold tracking-[0.08em] text-primary uppercase">
        {SPORT_LABELS[court.sport_code]}
      </span>
      <span className="mt-1 block font-display text-2xl leading-none tracking-wide uppercase">{court.name}</span>
      <span className="mt-3 block text-sm font-semibold">{formatMoney(court.normal_rate!)} /hr</span>
      <span className="block text-xs text-muted-foreground">Weekend {formatMoney(court.weekend_rate!)} /hr</span>
    </button>
  );
}

function DatePicker({
  dates,
  today,
  value,
  onChange,
}: {
  dates: LocalDate[];
  today: LocalDate;
  value: LocalDate;
  onChange: (date: LocalDate) => void;
}) {
  // The strip scrolls sideways on phones: bring a preselected date into view.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const active = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && active) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
  }, [value]);

  return (
    <>
      <p className="mb-3 text-sm font-semibold">{formatLocalDate(value)}</p>
      <div
        ref={strip}
        role="group"
        aria-label="Date"
        className="relative -mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-7 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {dates.map((date) => (
          <button
            key={date}
            type="button"
            aria-pressed={date === value}
            aria-label={formatLocalDate(date)}
            onClick={() => onChange(date)}
            className={cn(optionClass(date === value), "flex min-h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl sm:w-auto")}
          >
            <span className="text-xs font-semibold">
              {date === today ? "Today" : formatLocalDate(date, { weekday: "short" })}
            </span>
            <span className="text-sm font-bold">{formatLocalDate(date, { day: "numeric", month: "short" })}</span>
          </button>
        ))}
      </div>
    </>
  );
}
