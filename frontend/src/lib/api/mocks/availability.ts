/** Mock of Feature 8: availability and price quotes (public). */
import type {
  Availability,
  Court,
  DurationMinutes,
  LocalDate,
  Quote,
  QuoteInput,
  Slot,
} from "@/lib/api/models";
import type { Money } from "@/lib/api/types";
import { dayOfWeekOf, isLocalDate, localToUtc, toIsoUtc, toLocalParts } from "@/lib/time";

import type { MockFacility, MockState } from "./db";
import { Issues, fail, handle, notFound } from "./http";
import {
  DURATIONS,
  courtIsFree,
  dayEntry,
  effectiveHours,
  findCourt,
  fitsOpenHours,
  periodOf,
  priceSession,
} from "./rules";

const ISO_WITH_ZONE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** An active court of a PUBLISHED facility, else 404. */
export function bookableCourt(state: MockState, courtId: string): { facility: MockFacility; court: Court } {
  const found = findCourt(state, courtId);
  if (!found || !found.court.is_active || found.facility.status !== "PUBLISHED") notFound("Court");
  return found;
}

function parseInstant(issues: Issues, field: string, value: unknown): Date | null {
  if (typeof value !== "string" || !ISO_WITH_ZONE_RE.test(value) || Number.isNaN(Date.parse(value))) {
    issues.add([field], "Input should be an ISO 8601 datetime with a timezone", "datetime_parsing");
    return null;
  }
  return new Date(value);
}

/**
 * Validates a requested session and prices it. Shape problems are 422;
 * a slot that cannot be booked (past, closed, taken, unpriced) is
 * reported as `unavailableCode` with 409.
 */
export function priceRequest(
  state: MockState,
  courtId: string,
  body: Partial<QuoteInput>,
  now: Date,
  unavailableCode: "SLOT_UNAVAILABLE" | "SLOT_TAKEN",
): Quote {
  const { facility, court } = bookableCourt(state, courtId);
  const issues = new Issues();
  const start = parseInstant(issues, "start_at", body.start_at);
  const end = parseInstant(issues, "end_at", body.end_at);
  if (start && end) {
    const minutes = (end.getTime() - start.getTime()) / 60_000;
    if (!DURATIONS.includes(minutes as DurationMinutes)) {
      issues.add(["end_at"], "Sessions are 60, 90 or 120 minutes long");
    }
    if (toLocalParts(start).minutes % 30 !== 0) {
      issues.add(["start_at"], "Sessions start on the hour or half hour");
    }
  }
  issues.throwIfAny();

  const hours = effectiveHours(state, facility, court.id);
  const price = priceSession(court, start!, end!);
  const message = "That time is no longer available. Please pick another slot.";
  if (start! <= now || !fitsOpenHours(hours, start!, end!) || !price) {
    fail(409, "SLOT_UNAVAILABLE", message);
  }
  if (!courtIsFree(state, court.id, start!, end!, now)) {
    fail(409, unavailableCode, unavailableCode === "SLOT_TAKEN" ? "Someone has just requested this slot." : message);
  }
  return {
    court_id: court.id,
    start_at: toIsoUtc(start!),
    end_at: toIsoUtc(end!),
    price_lines: price.price_lines,
    total: price.total as Money,
  };
}

export function getAvailability(
  courtId: string,
  date: LocalDate,
  durationMinutes: number,
): Promise<Availability> {
  return handle((state, now) => {
    const { facility, court } = bookableCourt(state, courtId);
    const issues = new Issues("query");
    if (!isLocalDate(date)) issues.add(["date"], "Use YYYY-MM-DD");
    if (!DURATIONS.includes(durationMinutes as DurationMinutes)) {
      issues.add(["duration_minutes"], "Use 60, 90 or 120");
    }
    issues.throwIfAny();

    // Slots of the open period that starts on this date (it may run past midnight).
    const hours = effectiveHours(state, facility, court.id);
    const period = periodOf(dayEntry(hours, dayOfWeekOf(date)));
    const slots: Slot[] = [];
    if (period) {
      const first = Math.ceil(period.open / 30) * 30;
      for (let t = first; t + durationMinutes <= period.close; t += 30) {
        const start = localToUtc(date, t);
        const end = localToUtc(date, t + durationMinutes);
        slots.push({
          start_at: toIsoUtc(start),
          end_at: toIsoUtc(end),
          available: start > now && courtIsFree(state, court.id, start, end, now),
        });
      }
    }
    return { court_id: court.id, date, duration_minutes: durationMinutes as DurationMinutes, slots };
  });
}

export function getQuote(courtId: string, body: QuoteInput): Promise<Quote> {
  return handle((state, now) => priceRequest(state, courtId, body, now, "SLOT_UNAVAILABLE"));
}
