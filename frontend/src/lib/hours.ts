/** Weekly opening-hours helpers (pure). Days: 0 = Monday ... 6 = Sunday. */
import { ApiError } from "@/lib/api/errors";
import type { DayOfWeek, HoursDay, LocalDate } from "@/lib/api/models";
import { addDays, dayOfWeekOf, parseTimeOfDay, toLocalParts } from "@/lib/time";

export const DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_OPEN = "09:00";
export const DEFAULT_CLOSE = "22:00";

export type DayErrors = Partial<Record<DayOfWeek, string>>;

/** Seven entries in day order; missing days become closed. */
export function normalizeWeek(hours: HoursDay[]): HoursDay[] {
  return DAYS.map(
    (day) =>
      hours.find((h) => h.day_of_week === day) ?? {
        day_of_week: day,
        is_closed: true,
        opens_at: null,
        closes_at: null,
      },
  );
}

/** Same open/closed state and times on every day. Closed days ignore their times. */
export function weekEquals(a: HoursDay[], b: HoursDay[]): boolean {
  const x = normalizeWeek(a);
  const y = normalizeWeek(b);
  return DAYS.every((d) => {
    if (x[d].is_closed !== y[d].is_closed) return false;
    return x[d].is_closed || (x[d].opens_at === y[d].opens_at && x[d].closes_at === y[d].closes_at);
  });
}

/** closes_at earlier than opens_at: the day runs past midnight. */
export function runsPastMidnight(day: HoursDay): boolean {
  const open = parseTimeOfDay(day.opens_at);
  const close = parseTimeOfDay(day.closes_at);
  return !day.is_closed && open !== null && close !== null && close < open;
}

/** "08:00 - 01:00 (next day)" / "Closed". */
export function describeDay(day: HoursDay | undefined): string {
  if (!day || day.is_closed || !day.opens_at || !day.closes_at) return "Closed";
  return `${day.opens_at} – ${day.closes_at}${runsPastMidnight(day) ? " (next day)" : ""}`;
}

/** Client checks (UX only): open days need two valid, different times. */
export function validateWeekClient(week: HoursDay[]): DayErrors {
  const errors: DayErrors = {};
  for (const day of normalizeWeek(week)) {
    if (day.is_closed) continue;
    const open = parseTimeOfDay(day.opens_at);
    const close = parseTimeOfDay(day.closes_at);
    if (open === null || close === null) errors[day.day_of_week] = "Set both an opening and a closing time.";
    else if (open === close) errors[day.day_of_week] = "Opening and closing times must differ.";
  }
  return errors;
}

/** Outgoing body: closed days send null times. */
export function toHoursPayload(week: HoursDay[]): HoursDay[] {
  return normalizeWeek(week).map((d) =>
    d.is_closed ? { ...d, opens_at: null, closes_at: null } : d,
  );
}

/**
 * API errors -> per-day messages.
 * - 422 VALIDATION_ERROR: loc ["body","hours",i,field]; we always send days in order, so i = day.
 * - 422 OUTSIDE_FACILITY_HOURS: details.days = [day, ...]; facility hours give the allowed window.
 */
export function dayErrorsFrom(err: unknown, facilityHours?: HoursDay[]): DayErrors {
  const errors: DayErrors = {};
  if (!(err instanceof ApiError)) return errors;
  if (err.code === "OUTSIDE_FACILITY_HOURS" && Array.isArray(err.details.days)) {
    const facility = facilityHours ? normalizeWeek(facilityHours) : undefined;
    for (const d of err.details.days) {
      if (typeof d !== "number" || d < 0 || d > 6) continue;
      const window = facility ? describeDay(facility[d]) : "";
      errors[d as DayOfWeek] =
        window === "Closed" || !window
          ? "The facility is closed this day."
          : `Must fall within facility hours (${window}).`;
    }
  }
  if (err.code === "VALIDATION_ERROR" && Array.isArray(err.details.errors)) {
    for (const issue of err.details.errors as { loc?: unknown[]; msg?: string }[]) {
      const loc = issue.loc ?? [];
      const i = loc[0] === "body" ? loc[2] : loc[1];
      if ((loc[0] === "body" ? loc[1] : loc[0]) === "hours" && typeof i === "number" && i >= 0 && i <= 6) {
        errors[i as DayOfWeek] ??= issue.msg ?? "Check this day.";
      }
    }
  }
  return errors;
}

/**
 * The date whose slot grid holds this session. Availability lists slots under
 * the day the opening period starts, so Saturday 00:30 belongs to Friday when
 * Friday closes after that.
 */
export function openingDateOf(hours: HoursDay[], start: Date | string): LocalDate {
  const { date, minutes } = toLocalParts(start);
  const previous = addDays(date, -1);
  const day = normalizeWeek(hours)[dayOfWeekOf(previous)];
  const close = parseTimeOfDay(day.closes_at);
  return runsPastMidnight(day) && close !== null && minutes < close ? previous : date;
}
