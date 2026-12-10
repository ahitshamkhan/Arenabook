/** Mock of admin booking decisions: Features 10 (approve/reject) and 11 (complete/no-show). */
import type { AdminBooking, AdminBookingsQuery, RejectBookingInput } from "@/lib/api/models";
import type { Paginated } from "@/lib/api/types";
import { isLocalDate, toLocalParts } from "@/lib/time";

import type { MockBooking, MockState } from "./db";
import { Issues, fail, handle, iso, notFound, paginate, requireRole } from "./http";
import { invalidState, isBookingStatus } from "./bookings";
import { NO_SHOW_GRACE_MINUTES, toBooking } from "./rules";

function adminView(state: MockState, b: MockBooking): AdminBooking {
  return toBooking(state, b, true) as AdminBooking;
}

/** A booking at one of the admin's facilities, else 404 or 403. */
function managedBooking(state: MockState, id: string): MockBooking {
  const admin = requireRole(state, "ADMIN");
  const booking = state.bookings.find((b) => b.id === id);
  if (!booking) notFound("Booking");
  const facility = state.facilities.find((f) => f.id === booking.facility_id);
  if (facility?.admin_id !== admin.id) fail(403, "FORBIDDEN", "You don't manage this facility.");
  return booking;
}

/** Filters: status, facility_id, date (local date of start_at). Soonest session first. */
export function listAdminBookings(query: AdminBookingsQuery = {}): Promise<Paginated<AdminBooking>> {
  return handle((state) => {
    const admin = requireRole(state, "ADMIN");
    const issues = new Issues("query");
    if (query.status !== undefined && !isBookingStatus(query.status)) {
      issues.add(["status"], "Unknown booking status");
    }
    if (query.date !== undefined && !isLocalDate(query.date)) issues.add(["date"], "Use YYYY-MM-DD");
    issues.throwIfAny();
    if (query.facility_id) {
      const facility = state.facilities.find((f) => f.id === query.facility_id);
      if (!facility) notFound("Facility");
      if (facility.admin_id !== admin.id) fail(403, "FORBIDDEN", "You don't manage this facility.");
    }

    const managed = new Set(state.facilities.filter((f) => f.admin_id === admin.id).map((f) => f.id));
    const items = state.bookings
      .filter((b) => managed.has(b.facility_id))
      .filter((b) => !query.status || b.status === query.status)
      .filter((b) => !query.facility_id || b.facility_id === query.facility_id)
      .filter((b) => !query.date || toLocalParts(b.start_at).date === query.date)
      .sort((a, b) => a.start_at.localeCompare(b.start_at))
      .map((b) => adminView(state, b));
    return paginate(items, query.page, query.page_size);
  });
}

export function approveBooking(id: string): Promise<AdminBooking> {
  return handle((state, now) => {
    const booking = managedBooking(state, id);
    if (booking.status !== "PENDING") invalidState(booking);
    booking.status = "CONFIRMED";
    booking.hold_expires_at = null;
    booking.updated_at = iso(now);
    return adminView(state, booking);
  });
}

export function rejectBooking(id: string, body: RejectBookingInput): Promise<AdminBooking> {
  return handle((state, now) => {
    const booking = managedBooking(state, id);
    const issues = new Issues();
    const reason = issues.requireText("reason", body?.reason, 500);
    issues.throwIfAny();
    if (booking.status !== "PENDING") invalidState(booking);
    booking.status = "REJECTED";
    booking.rejection_reason = reason;
    booking.hold_expires_at = null;
    booking.updated_at = iso(now);
    return adminView(state, booking);
  });
}

/** Allowed once the session has ended (UC-BKG-006 alt 4.b). */
export function completeBooking(id: string): Promise<AdminBooking> {
  return handle((state, now) => {
    const booking = managedBooking(state, id);
    if (booking.status !== "CONFIRMED") invalidState(booking);
    if (new Date(booking.end_at) > now) {
      fail(409, "SESSION_NOT_ENDED", "You can mark a booking completed once its session has ended.", {
        end_at: booking.end_at,
      });
    }
    booking.status = "COMPLETED";
    booking.updated_at = iso(now);
    return adminView(state, booking);
  });
}

/** Allowed from 15 minutes after the session start. */
export function markNoShow(id: string): Promise<AdminBooking> {
  return handle((state, now) => {
    const booking = managedBooking(state, id);
    if (booking.status !== "CONFIRMED") invalidState(booking);
    const graceEnds = new Date(booking.start_at).getTime() + NO_SHOW_GRACE_MINUTES * 60_000;
    if (now.getTime() < graceEnds) {
      fail(409, "GRACE_PERIOD_NOT_OVER", "You can mark a no-show 15 minutes after the session starts.", {
        grace_ends_at: iso(new Date(graceEnds)),
      });
    }
    booking.status = "NO_SHOW";
    booking.updated_at = iso(now);
    return adminView(state, booking);
  });
}
