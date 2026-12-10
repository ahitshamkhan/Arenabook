/** Loading the customer's bookings for the dashboard and My Bookings. */
import { fetchAll } from "@/lib/api/fetch-all";
import type { Booking } from "@/lib/api/models";
import { listMyBookings } from "@/lib/api/services/bookings";

/** The contract's "upcoming": PENDING or CONFIRMED with end_at in the future. Pure. */
export function isUpcoming(b: Pick<Booking, "status" | "end_at">, now: Date): boolean {
  return (b.status === "PENDING" || b.status === "CONFIRMED") && new Date(b.end_at) > now;
}

/**
 * Everything that isn't upcoming, newest session first. The API has no "past"
 * filter. This includes confirmed sessions that have ended but that the
 * facility hasn't closed yet, which would otherwise be in neither list.
 */
export async function loadPastBookings(): Promise<Booking[]> {
  const all = await fetchAll((page) => listMyBookings(page));
  const now = new Date();
  return all.filter((b) => !isUpcoming(b, now)).sort((a, b) => b.start_at.localeCompare(a.start_at));
}
