/** ADMIN booking decisions: Features 10 (approve/reject) and 11 (complete/no-show). */
import { get, post } from "../client";
import { usesMock } from "../config";
import type { AdminBooking, AdminBookingsQuery } from "../models";
import type { Paginated } from "../types";

const mock = () => import("../mocks/admin-bookings");
const USE_MOCKS = usesMock("admin-bookings");
const path = (bookingId: string, action: string) =>
  `/admin/bookings/${encodeURIComponent(bookingId)}/${action}`;

/** Bookings at this admin's facilities, with the customer's contact details. */
export async function listAdminBookings(
  query: AdminBookingsQuery = {},
): Promise<Paginated<AdminBooking>> {
  return USE_MOCKS
    ? (await mock()).listAdminBookings(query)
    : get<Paginated<AdminBooking>>("/admin/bookings", { query });
}

/** 409 INVALID_STATE with details.current_status. */
export async function approveBooking(bookingId: string): Promise<AdminBooking> {
  return USE_MOCKS
    ? (await mock()).approveBooking(bookingId)
    : post<AdminBooking>(path(bookingId, "approve"));
}

export async function rejectBooking(bookingId: string, reason: string): Promise<AdminBooking> {
  return USE_MOCKS
    ? (await mock()).rejectBooking(bookingId, { reason })
    : post<AdminBooking>(path(bookingId, "reject"), { reason });
}

/** 409 SESSION_NOT_ENDED with details.end_at until the session has ended. */
export async function completeBooking(bookingId: string): Promise<AdminBooking> {
  return USE_MOCKS
    ? (await mock()).completeBooking(bookingId)
    : post<AdminBooking>(path(bookingId, "complete"));
}

/** 409 GRACE_PERIOD_NOT_OVER until 15 minutes after the start. */
export async function markNoShow(bookingId: string): Promise<AdminBooking> {
  return USE_MOCKS
    ? (await mock()).markNoShow(bookingId)
    : post<AdminBooking>(path(bookingId, "no-show"));
}
