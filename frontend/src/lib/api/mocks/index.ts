/**
 * Demo helpers for mock mode. Services load the handlers with dynamic
 * import(), so none of this ships in the bundle path when mocks are off.
 */
import { pkr, toPaisa } from "@/lib/money";
import { toIsoUtc } from "@/lib/time";

import { loadState, resetState, saveState } from "./db";
import { findCourt } from "./rules";

export { DEMO_ACCOUNTS } from "./seed";
export { getDemoVerificationToken } from "./auth";

/** Restores the seed data (users, facilities, bookings) and signs out. */
export function resetDemoData(): void {
  resetState();
}

/** Extra charge per hour used by simulatePriceChange, in paisa (PKR 200). */
const PRICE_BUMP = 200 * 100;

/**
 * Raises both hourly rates of a court, as if the admin had just saved new
 * prices, so a review page that is already open gets PRICE_CHANGED.
 * Without a court id it uses the first priced court.
 */
export function simulatePriceChange(courtId: string | null) {
  const state = loadState();
  const court =
    (courtId && findCourt(state, courtId)?.court) ||
    state.facilities.flatMap((f) => f.courts).find((c) => c.normal_rate && c.weekend_rate);
  if (!court?.normal_rate || !court.weekend_rate) return null;
  court.normal_rate = pkr(toPaisa(court.normal_rate.amount) + PRICE_BUMP);
  court.weekend_rate = pkr(toPaisa(court.weekend_rate.amount) + PRICE_BUMP);
  saveState(state);
  return { name: court.name, normal_rate: court.normal_rate, weekend_rate: court.weekend_rate };
}

const DAY_MS = 24 * 60 * 60_000;

/**
 * Moves every confirmed session that hasn't ended back by whole days, so it
 * ended recently at the same time of day and can be marked completed.
 */
export function finishConfirmedSessions(): number {
  const state = loadState();
  const now = Date.now();
  const running = state.bookings.filter((b) => b.status === "CONFIRMED" && new Date(b.end_at).getTime() > now);
  for (const b of running) {
    const shift = Math.ceil((new Date(b.end_at).getTime() - now) / DAY_MS) * DAY_MS;
    b.start_at = toIsoUtc(new Date(new Date(b.start_at).getTime() - shift));
    b.end_at = toIsoUtc(new Date(new Date(b.end_at).getTime() - shift));
  }
  saveState(state);
  return running.length;
}

/** Ends every live hold now. The next read turns those bookings EXPIRED (BR-BKG-02). */
export function expirePendingHolds(): number {
  const state = loadState();
  const now = toIsoUtc(new Date());
  const pending = state.bookings.filter((b) => b.status === "PENDING");
  for (const b of pending) b.hold_expires_at = now;
  saveState(state);
  return pending.length;
}
