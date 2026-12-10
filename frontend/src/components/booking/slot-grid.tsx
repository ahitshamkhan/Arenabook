"use client";

// Client component: loads availability in the browser and handles slot clicks.

import { CalendarX2 } from "lucide-react";

import { EmptyState, ErrorState } from "@/components/states";
import { getErrorMessage } from "@/lib/api/errors";
import type { DurationMinutes, LocalDate, Slot } from "@/lib/api/models";
import { getAvailability } from "@/lib/api/services/availability";
import { useResource } from "@/lib/hooks/use-resource";
import { formatLocalTime, localToUtc, toLocalParts } from "@/lib/time";
import { cn } from "@/lib/utils";

const PERIODS = [
  { label: "Morning", until: 12 * 60 },
  { label: "Afternoon", until: 17 * 60 },
  { label: "Evening", until: 21 * 60 },
  { label: "Night", until: Infinity },
];

/** Groups slots by minutes since the selected date's midnight, so 00:30 the next day is "Night". Pure. */
export function groupSlots(slots: Slot[], date: LocalDate) {
  const midnight = localToUtc(date, 0).getTime();
  const periodOf = (s: Slot) => {
    const minutes = (new Date(s.start_at).getTime() - midnight) / 60_000;
    return PERIODS.findIndex((p) => minutes < p.until);
  };
  return PERIODS.map((p, i) => ({ label: p.label, slots: slots.filter((s) => periodOf(s) === i) })).filter(
    (g) => g.slots.length > 0,
  );
}

type SlotGridProps = {
  courtId: string;
  date: LocalDate;
  duration: DurationMinutes;
  selected: string | null;
  onSelect: (slot: Slot) => void;
};

/** Mount with a key of court + date + duration: each combination loads its own slots. */
export function SlotGrid({ courtId, date, duration, selected, onSelect }: SlotGridProps) {
  const { state, reload } = useResource(() => getAvailability(courtId, date, duration), "availability");

  if (state.status === "loading") {
    return (
      <div role="status" className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        <span className="sr-only">Loading slots…</span>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} aria-hidden className="h-14 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }
  if (state.status === "error") {
    return <ErrorState title="Couldn't load slots" message={getErrorMessage(state.error)} onRetry={reload} />;
  }

  const { slots } = state.data;
  if (!slots.some((s) => s.available)) {
    return (
      <EmptyState
        icon={CalendarX2}
        title={slots.length ? "No slots left on this day" : "Closed on this day"}
        description="Try another date, court or a shorter session."
      />
    );
  }

  return (
    <div className="flex flex-col gap-7">
      {groupSlots(slots, date).map((group) => {
        const open = group.slots.filter((s) => s.available).length;
        return (
          <section key={group.label} aria-label={group.label}>
            <div className="mb-3 flex items-center justify-between rounded-xl bg-muted px-4 py-3">
              <h3 className="font-display text-2xl leading-none tracking-wide uppercase">{group.label}</h3>
              <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold">{open} open</span>
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {group.slots.map((slot) => (
                <li key={slot.start_at}>
                  <SlotButton
                    slot={slot}
                    nextDay={toLocalParts(slot.start_at).date !== date}
                    selected={slot.available && slot.start_at === selected}
                    onSelect={onSelect}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function SlotButton({
  slot,
  nextDay,
  selected,
  onSelect,
}: {
  slot: Slot;
  nextDay: boolean;
  selected: boolean;
  onSelect: (slot: Slot) => void;
}) {
  return (
    <button
      type="button"
      disabled={!slot.available}
      aria-pressed={selected}
      onClick={() => onSelect(slot)}
      className={cn(
        "flex min-h-14 w-full flex-col items-center justify-center rounded-xl border px-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-md"
          : slot.available
            ? "bg-card hover:border-primary hover:bg-brand-mint/40"
            : "cursor-not-allowed border-transparent bg-muted/60 text-muted-foreground",
      )}
    >
      <span className={cn(!slot.available && "line-through")}>
        {formatLocalTime(slot.start_at)} – {formatLocalTime(slot.end_at)}
      </span>
      {!slot.available ? <span className="text-xs font-normal">Taken</span> : null}
      {slot.available && nextDay ? <span className="text-xs font-normal">next day</span> : null}
    </button>
  );
}
