/**
 * Business rules the mock enforces, kept pure (state in, value out) so they
 * are easy to unit test: opening hours, holds, overlaps, weekend pricing,
 * publish requirements, and the response shapes the contract defines.
 */
import type {
  Booking,
  Court,
  DayOfWeek,
  Facility,
  FacilityCard,
  HoursDay,
  PriceLine,
  PublishRequirement,
  SportCode,
} from "@/lib/api/models";
import type { Money } from "@/lib/api/types";
import { fromPaisa, pkr, toPaisa } from "@/lib/money";
import {
  MINUTES_PER_DAY,
  addDays,
  dayOfWeekOf,
  localToUtc,
  parseTimeOfDay,
  toIsoUtc,
  toLocalParts,
} from "@/lib/time";

import type { MockBooking, MockFacility, MockState } from "./db";
import type { Issues } from "./http";

export const HOLD_MINUTES = 30;
export const NO_SHOW_GRACE_MINUTES = 15;
export const DURATIONS = [60, 90, 120] as const;
const MINUTE = 60_000;

export const SPORT_NAMES: Record<SportCode, string> = {
  CRICKET: "Indoor Cricket",
  BADMINTON: "Badminton",
  TABLE_TENNIS: "Table Tennis",
  PADEL: "Padel",
};
export const SPORT_CODES = Object.keys(SPORT_NAMES) as SportCode[];

// ---------------------------------------------------------------- hours

/** Open period of one day in minutes after that day's midnight; close may exceed 1440. */
export function periodOf(day: HoursDay | undefined): { open: number; close: number } | null {
  if (!day || day.is_closed) return null;
  const open = parseTimeOfDay(day.opens_at);
  let close = parseTimeOfDay(day.closes_at);
  if (open === null || close === null || open === close) return null;
  if (close < open) close += MINUTES_PER_DAY;
  return { open, close };
}

export function dayEntry(hours: HoursDay[], day: DayOfWeek): HoursDay | undefined {
  return hours.find((h) => h.day_of_week === day);
}

/** Validates a full week: 7 entries, days 0-6 once each, valid "HH:MM" when open. */
export function validateWeek(issues: Issues, hours: unknown): HoursDay[] {
  if (!Array.isArray(hours) || hours.length !== 7) {
    issues.add(["hours"], "Provide exactly 7 days (0 = Monday ... 6 = Sunday)");
    return [];
  }
  const seen = new Set<number>();
  const week: HoursDay[] = [];
  hours.forEach((raw: Partial<HoursDay>, i) => {
    const day = raw?.day_of_week;
    if (typeof day !== "number" || !Number.isInteger(day) || day < 0 || day > 6 || seen.has(day)) {
      issues.add(["hours", i, "day_of_week"], "Each day of week 0-6 must appear exactly once");
      return;
    }
    seen.add(day);
    if (raw.is_closed === true) {
      week.push({ day_of_week: day as DayOfWeek, is_closed: true, opens_at: null, closes_at: null });
      return;
    }
    const open = parseTimeOfDay(raw.opens_at);
    const close = parseTimeOfDay(raw.closes_at);
    if (open === null) issues.add(["hours", i, "opens_at"], 'Use 24h time "HH:MM"');
    if (close === null) issues.add(["hours", i, "closes_at"], 'Use 24h time "HH:MM"');
    if (open !== null && close !== null && open === close) {
      issues.add(["hours", i, "closes_at"], "Closing time must differ from opening time");
    }
    week.push({
      day_of_week: day as DayOfWeek,
      is_closed: false,
      opens_at: raw.opens_at ?? null,
      closes_at: raw.closes_at ?? null,
    });
  });
  return week.sort((a, b) => a.day_of_week - b.day_of_week);
}

/** Days where the court is open outside its facility's open period. */
export function daysOutsideFacility(court: HoursDay[], facility: HoursDay[]): DayOfWeek[] {
  const bad: DayOfWeek[] = [];
  for (const day of court) {
    const c = periodOf(day);
    if (!c) continue;
    const f = periodOf(dayEntry(facility, day.day_of_week));
    if (!f || c.open < f.open || c.close > f.close) bad.push(day.day_of_week);
  }
  return bad;
}

export function effectiveHours(state: MockState, facility: MockFacility, courtId: string): HoursDay[] {
  return state.court_schedules[courtId] ?? facility.hours;
}

/** UTC interval of the open period that starts on a local date, if any. */
export function openIntervalOn(hours: HoursDay[], date: string): { start: Date; end: Date } | null {
  const p = periodOf(dayEntry(hours, dayOfWeekOf(date)));
  return p ? { start: localToUtc(date, p.open), end: localToUtc(date, p.close) } : null;
}

/** True when [start, end) fits inside one open period (that day's, or the previous day's past-midnight one). */
export function fitsOpenHours(hours: HoursDay[], start: Date, end: Date): boolean {
  const date = toLocalParts(start).date;
  return [addDays(date, -1), date].some((d) => {
    const interval = openIntervalOn(hours, d);
    return !!interval && start >= interval.start && end <= interval.end;
  });
}

// ---------------------------------------------------------------- bookings

/** BR-BKG-02: PENDING past its hold reads as EXPIRED. Runs before every mock request. */
export function sweepExpiredHolds(state: MockState, now: Date): void {
  for (const b of state.bookings) {
    if (b.status === "PENDING" && b.hold_expires_at && new Date(b.hold_expires_at) <= now) {
      b.status = "EXPIRED";
      // It expired when the hold ran out, not when someone next looked.
      b.updated_at = b.hold_expires_at;
    }
  }
}

/** Bookings that block a court: CONFIRMED, or PENDING with a live hold (ADR-002). */
export function isBlocking(b: MockBooking, now: Date): boolean {
  if (b.status === "CONFIRMED") return true;
  return b.status === "PENDING" && !!b.hold_expires_at && new Date(b.hold_expires_at) > now;
}

export function overlaps(aStart: Date, aEnd: Date, bStart: string, bEnd: string): boolean {
  return aStart < new Date(bEnd) && new Date(bStart) < aEnd;
}

export function courtIsFree(
  state: MockState,
  courtId: string,
  start: Date,
  end: Date,
  now: Date,
): boolean {
  return !state.bookings.some(
    (b) => b.court_id === courtId && isBlocking(b, now) && overlaps(start, end, b.start_at, b.end_at),
  );
}

/** Hold lasts until the earlier of submit + 30 min or the session start. */
export function holdExpiry(now: Date, start: Date): Date {
  return new Date(Math.min(now.getTime() + HOLD_MINUTES * MINUTE, start.getTime()));
}

// ---------------------------------------------------------------- pricing

/** Saturday 00:00 to Monday 00:00 local (BR-PR-03). */
export function isWeekendMinute(instant: Date): boolean {
  const { dayOfWeek } = toLocalParts(instant);
  return dayOfWeek === 5 || dayOfWeek === 6;
}

/** "90" minutes -> "1.5". */
export function formatHours(minutes: number): string {
  return String(Math.round((minutes / 60) * 100) / 100);
}

/**
 * Splits a session into normal and weekend minutes (30-minute steps; slots
 * start on the hour or half hour and midnight falls on a step) and prices each.
 */
export function priceSession(
  court: Court,
  start: Date,
  end: Date,
): { price_lines: PriceLine[]; total: Money } | null {
  if (!court.normal_rate || !court.weekend_rate) return null;
  let normal = 0;
  let weekend = 0;
  for (let t = start.getTime(); t < end.getTime(); t += 30 * MINUTE) {
    if (isWeekendMinute(new Date(t))) weekend += 30;
    else normal += 30;
  }
  const lines: PriceLine[] = [];
  const add = (label: PriceLine["label"], minutes: number, rate: Money) => {
    if (!minutes) return;
    lines.push({
      label,
      hours: formatHours(minutes),
      rate,
      amount: pkr((toPaisa(rate.amount) * minutes) / 60),
    });
  };
  add("Normal rate", normal, court.normal_rate);
  add("Weekend rate", weekend, court.weekend_rate);
  const total = lines.reduce((sum, l) => sum + toPaisa(l.amount.amount), 0);
  return { price_lines: lines, total: { amount: fromPaisa(total), currency: "PKR" } };
}

// ---------------------------------------------------------------- facilities

export function activeCourts(f: Facility): Court[] {
  return f.courts.filter((c) => c.is_active);
}

/** Facility.sports = distinct sports of its active courts. */
export function refreshDerived(f: MockFacility, now: Date): void {
  f.sports = SPORT_CODES.filter((code) => activeCourts(f).some((c) => c.sport_code === code));
  f.updated_at = toIsoUtc(now);
}

/** Publish requirements (BR-FAC-02), as the contract's fixed keys. */
export function publishMissing(f: Facility): PublishRequirement[] {
  const missing: PublishRequirement[] = [];
  const active = activeCourts(f);
  if (!f.hours.some((h) => periodOf(h))) missing.push("FACILITY_HOURS");
  if (!active.length) missing.push("ACTIVE_COURT");
  if (!active.length || active.some((c) => !c.normal_rate || !c.weekend_rate)) {
    missing.push("COURT_PRICING");
  }
  if (!f.phone.trim()) missing.push("CONTACT_PHONE");
  if (!f.address.trim()) missing.push("ADDRESS");
  return missing;
}

/** Strips server-only fields. Public responses show active courts only. */
export function toFacility(f: MockFacility, publicView = false): Facility {
  const facility: Partial<MockFacility> = { ...f };
  delete facility.admin_id;
  const result = facility as Facility;
  return publicView ? { ...result, courts: activeCourts(f) } : result;
}

export function toFacilityCard(f: Facility): FacilityCard {
  const rates = activeCourts(f)
    .map((c) => c.normal_rate)
    .filter((r): r is Money => !!r)
    .sort((a, b) => toPaisa(a.amount) - toPaisa(b.amount));
  return {
    id: f.id,
    name: f.name,
    area: f.area,
    city: f.city,
    sports: f.sports,
    starting_rate: rates[0] ?? null,
    court_count: activeCourts(f).length,
  };
}

export function findCourt(state: MockState, courtId: string) {
  for (const facility of state.facilities) {
    const court = facility.courts.find((c) => c.id === courtId);
    if (court) return { facility, court };
  }
  return null;
}

/** Booking as the contract shapes it; user only for admin responses. */
export function toBooking(state: MockState, b: MockBooking, withUser: boolean): Booking {
  const facility = state.facilities.find((f) => f.id === b.facility_id);
  const court = facility?.courts.find((c) => c.id === b.court_id);
  const user = state.users.find((u) => u.id === b.user_id);
  const booking: Booking = {
    id: b.id,
    status: b.status,
    facility: { id: b.facility_id, name: facility?.name ?? "", area: facility?.area ?? "" },
    court: { id: b.court_id, name: court?.name ?? "", sport_code: court?.sport_code ?? "BADMINTON" },
    start_at: b.start_at,
    end_at: b.end_at,
    price_lines: b.price_lines,
    total: b.total,
    hold_expires_at: b.hold_expires_at,
    rejection_reason: b.rejection_reason,
    created_at: b.created_at,
    updated_at: b.updated_at,
  };
  if (withUser && user) {
    booking.user = { id: user.id, full_name: user.full_name, phone: user.phone, email: user.email };
  }
  return booking;
}
