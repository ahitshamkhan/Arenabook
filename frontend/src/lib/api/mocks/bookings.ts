/** Mock of customer bookings: Features 10, 11 (withdraw) and 12 (dashboard list). */
import type {
  Booking,
  BookingStatus,
  CreateBookingInput,
  MyBookingsQuery,
} from "@/lib/api/models";
import type { Paginated } from "@/lib/api/types";
import { isValidAmount, moneyEquals } from "@/lib/money";

import type { MockBooking, MockState } from "./db";
import { Issues, fail, handle, iso, newId, notFound, paginate, requireUser } from "./http";
import { priceRequest } from "./availability";
import { holdExpiry, isBlocking, overlaps, toBooking } from "./rules";

export function invalidState(b: MockBooking): never {
  fail(409, "INVALID_STATE", `This booking is ${b.status.toLowerCase().replace("_", " ")} and can't be changed that way.`, {
    current_status: b.status,
  });
}

export function createBooking(body: CreateBookingInput): Promise<Booking> {
  return handle((state, now) => {
    const user = requireUser(state);
    if (user.role === "ADMIN") fail(403, "FORBIDDEN", "Admin accounts can't book courts.");
    const issues = new Issues();
    if (typeof body?.court_id !== "string" || !body.court_id) {
      issues.add(["court_id"], "Field required", "missing");
    }
    const expected = body?.expected_total;
    if (!expected || expected.currency !== "PKR" || !isValidAmount(expected.amount)) {
      issues.add(["expected_total"], 'Use {"amount": "1500.00", "currency": "PKR"}');
    }
    issues.throwIfAny();

    // Own overlapping requests are checked first so the message is specific.
    const start = new Date(body.start_at);
    const end = new Date(body.end_at);
    if (
      !Number.isNaN(start.getTime()) &&
      !Number.isNaN(end.getTime()) &&
      state.bookings.some(
        (b) => b.user_id === user.id && isBlocking(b, now) && overlaps(start, end, b.start_at, b.end_at),
      )
    ) {
      fail(409, "OVERLAPS_OWN_BOOKING", "You already have a booking at this time.");
    }

    const quote = priceRequest(state, body.court_id, body, now, "SLOT_TAKEN");
    if (!moneyEquals(quote.total, expected!)) {
      fail(409, "PRICE_CHANGED", "The price for this slot has changed. Please review the new total.", { quote });
    }

    const court = state.facilities.flatMap((f) => f.courts).find((c) => c.id === body.court_id)!;
    const booking: MockBooking = {
      id: newId(),
      status: "PENDING",
      user_id: user.id,
      facility_id: court.facility_id,
      court_id: court.id,
      start_at: quote.start_at,
      end_at: quote.end_at,
      price_lines: quote.price_lines,
      total: quote.total,
      hold_expires_at: iso(holdExpiry(now, new Date(quote.start_at))),
      rejection_reason: null,
      created_at: iso(now),
      updated_at: iso(now),
    };
    state.bookings.push(booking);
    return toBooking(state, booking, false);
  });
}

const STATUSES: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED",
  "COMPLETED",
  "NO_SHOW",
  "CANCELLED",
];

export function isBookingStatus(value: unknown): value is BookingStatus {
  return STATUSES.includes(value as BookingStatus);
}

/** status=upcoming: PENDING or CONFIRMED that has not ended, soonest first. Otherwise newest first. */
export function listMyBookings(query: MyBookingsQuery = {}): Promise<Paginated<Booking>> {
  return handle((state, now) => {
    const user = requireUser(state);
    const { status } = query;
    if (status !== undefined && status !== "upcoming" && !isBookingStatus(status)) {
      new Issues("query").add(["status"], "Unknown booking status").throwIfAny();
    }
    let mine = state.bookings.filter((b) => b.user_id === user.id);
    if (status === "upcoming") {
      mine = mine
        .filter((b) => (b.status === "PENDING" || b.status === "CONFIRMED") && new Date(b.end_at) > now)
        .sort((a, b) => a.start_at.localeCompare(b.start_at));
    } else {
      if (status) mine = mine.filter((b) => b.status === status);
      mine = mine.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return paginate(mine.map((b) => toBooking(state, b, false)), query.page, query.page_size);
  });
}

/** 404 for someone else's booking too, so ids can't be probed. */
function ownBooking(state: MockState, id: string): MockBooking {
  const user = requireUser(state);
  const booking = state.bookings.find((b) => b.id === id && b.user_id === user.id);
  if (!booking) notFound("Booking");
  return booking;
}

export function getMyBooking(id: string): Promise<Booking> {
  return handle((state) => toBooking(state, ownBooking(state, id), false));
}

/** Only a PENDING request can be withdrawn (cancelling a confirmed one is Feature 14). */
export function withdrawBooking(id: string): Promise<Booking> {
  return handle((state, now) => {
    const booking = ownBooking(state, id);
    if (booking.status !== "PENDING") invalidState(booking);
    booking.status = "WITHDRAWN";
    booking.hold_expires_at = null;
    booking.updated_at = iso(now);
    return toBooking(state, booking, false);
  });
}
