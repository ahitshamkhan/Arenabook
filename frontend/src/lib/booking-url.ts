/**
 * The slot picker keeps its whole selection in the URL, so it survives the
 * trip through /login?next= and can be shared. All pure.
 */
import type { DurationMinutes, LocalDate } from "@/lib/api/models";
import { addDays, isLocalDate, parseUtcInstant, toIsoUtc } from "@/lib/time";

export const DURATIONS: DurationMinutes[] = [60, 90, 120];
/** Today plus the next 13 days. */
export const BOOKING_DAYS = 14;

type Params = { get(name: string): string | null };

export type Selection = {
  court: string | null;
  date: LocalDate;
  duration: DurationMinutes;
  /** Selected slot start, UTC. */
  start: string | null;
};

export function bookingDates(today: LocalDate): LocalDate[] {
  return Array.from({ length: BOOKING_DAYS }, (_, i) => addDays(today, i));
}

/** Reads the selection; anything invalid falls back to a default, and a bad date drops the slot. */
export function readSelection(params: Params, today: LocalDate): Selection {
  const rawDate = params.get("date") ?? "";
  const dateOk = isLocalDate(rawDate) && rawDate >= today && rawDate <= addDays(today, BOOKING_DAYS - 1);
  const duration = DURATIONS.find((d) => String(d) === params.get("duration")) ?? 60;
  const start = dateOk ? parseUtcInstant(params.get("start")) : null;
  return {
    court: params.get("court"),
    date: dateOk ? rawDate : today,
    duration,
    start: start ? toIsoUtc(start) : null,
  };
}

export function endOf(start: string, duration: DurationMinutes): string {
  return toIsoUtc(new Date(new Date(start).getTime() + duration * 60_000));
}

export function bookHref(facilityId: string, selection: Partial<Selection>): string {
  const query = new URLSearchParams();
  if (selection.court) query.set("court", selection.court);
  if (selection.date) query.set("date", selection.date);
  if (selection.duration) query.set("duration", String(selection.duration));
  if (selection.start) query.set("start", selection.start);
  const qs = query.toString();
  return `/facilities/${encodeURIComponent(facilityId)}/book${qs ? `?${qs}` : ""}`;
}

export function reviewHref(facilityId: string, court: string, start: string, end: string): string {
  return `/facilities/${encodeURIComponent(facilityId)}/book/review?${new URLSearchParams({ court, start, end })}`;
}
