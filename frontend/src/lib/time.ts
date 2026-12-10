/**
 * Facility-local time helpers (pure). The contract sends UTC on the wire and
 * shows Asia/Karachi in the UI. Pakistan has no daylight saving, so local time
 * is always UTC+05:00 and a fixed offset is exact.
 */
import type { DayOfWeek, LocalDate, TimeOfDay } from "@/lib/api/models";

export const FACILITY_TIME_ZONE = "Asia/Karachi";
const OFFSET_MINUTES = 5 * 60;
const MINUTE = 60_000;
export const MINUTES_PER_DAY = 24 * 60;

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "HH:MM" -> minutes after midnight, or null when not a valid 24h time. */
export function parseTimeOfDay(value: string | null | undefined): number | null {
  const match = TIME_RE.exec(value ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** Minutes after midnight -> "HH:MM" (wraps past 24h). */
export function formatTimeOfDay(minutes: number): TimeOfDay {
  const m = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** True for a real calendar date in "YYYY-MM-DD" form. */
export function isLocalDate(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const d = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return d.toISOString().slice(0, 10) === value;
}

/** Local date + minutes after its midnight (may exceed 1440) -> UTC Date. */
export function localToUtc(date: LocalDate, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + (minutes - OFFSET_MINUTES) * MINUTE);
}

/** UTC instant -> facility-local date, minutes after midnight and day of week. */
export function toLocalParts(instant: Date | string): {
  date: LocalDate;
  minutes: number;
  dayOfWeek: DayOfWeek;
} {
  const shifted = new Date(new Date(instant).getTime() + OFFSET_MINUTES * MINUTE);
  return {
    date: shifted.toISOString().slice(0, 10),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
    // getUTCDay: 0 = Sunday. The contract uses 0 = Monday.
    dayOfWeek: ((shifted.getUTCDay() + 6) % 7) as DayOfWeek,
  };
}

/** Day of week of a local date, 0 = Monday ... 6 = Sunday. */
export function dayOfWeekOf(date: LocalDate): DayOfWeek {
  const [y, m, d] = date.split("-").map(Number);
  return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) as DayOfWeek;
}

/** Adds whole days to a local date. */
export function addDays(date: LocalDate, days: number): LocalDate {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Today's date in facility local time. */
export function todayLocal(now: Date = new Date()): LocalDate {
  return toLocalParts(now).date;
}

/** UTC instant -> facility-local "HH:MM". */
export function formatLocalTime(instant: Date | string): TimeOfDay {
  return formatTimeOfDay(toLocalParts(instant).minutes);
}

/** "2026-12-11" -> "Fri, 11 Dec 2026". The date is already local, so it is formatted as-is. */
export function formatLocalDate(
  date: LocalDate,
  options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" },
): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Session in facility time: "Fri, 11 Dec 2026, 23:30 – 01:00". The date is the start date. */
export function formatSession(start: string, end: string): string {
  return `${formatLocalDate(toLocalParts(start).date)}, ${formatLocalTime(start)} – ${formatLocalTime(end)}`;
}

/** UTC instant -> "10 Dec, 14:45" in facility time. */
export function formatLocalDateTime(instant: string): string {
  return `${formatLocalDate(toLocalParts(instant).date, { day: "numeric", month: "short" })}, ${formatLocalTime(instant)}`;
}

/** Strict UTC instant from a URL ("2026-12-12T13:00:00Z"), or null. */
export function parseUtcInstant(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(value)) return null;
  const instant = new Date(value);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

/** ISO 8601 UTC without milliseconds, e.g. "2026-12-12T13:00:00Z". */
export function toIsoUtc(instant: Date): string {
  return instant.toISOString().replace(/\.\d{3}Z$/, "Z");
}
