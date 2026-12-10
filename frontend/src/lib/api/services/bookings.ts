/** Customer bookings: Features 10, 11 (withdraw) and 12 (dashboard). Login required. */
import { get, post } from "../client";
import { usesMock } from "../config";
import type { Booking, CreateBookingInput, MyBookingsQuery } from "../models";
import type { Paginated } from "../types";

const mock = () => import("../mocks/bookings");
const USE_MOCKS = usesMock("bookings");

/**
 * 201 Booking (PENDING). 409 SLOT_TAKEN, OVERLAPS_OWN_BOOKING, or
 * PRICE_CHANGED with details.quote: show it, then resubmit with its total.
 */
export async function createBooking(body: CreateBookingInput): Promise<Booking> {
  return USE_MOCKS ? (await mock()).createBooking(body) : post<Booking>("/bookings", body);
}

/** status "upcoming" = PENDING or CONFIRMED that has not ended. */
export async function listMyBookings(query: MyBookingsQuery = {}): Promise<Paginated<Booking>> {
  return USE_MOCKS
    ? (await mock()).listMyBookings(query)
    : get<Paginated<Booking>>("/bookings/me", { query });
}

/** 404 also for someone else's booking. */
export async function getMyBooking(bookingId: string): Promise<Booking> {
  return USE_MOCKS
    ? (await mock()).getMyBooking(bookingId)
    : get<Booking>(`/bookings/${encodeURIComponent(bookingId)}`);
}

/** 409 INVALID_STATE with details.current_status. */
export async function withdrawBooking(bookingId: string): Promise<Booking> {
  return USE_MOCKS
    ? (await mock()).withdrawBooking(bookingId)
    : post<Booking>(`/bookings/${encodeURIComponent(bookingId)}/withdraw`);
}
