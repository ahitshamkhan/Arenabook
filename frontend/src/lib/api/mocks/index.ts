/**
 * Demo helpers for mock mode. Services load the handlers with dynamic
 * import(), so none of this ships in the bundle path when mocks are off.
 */
import { resetState } from "./db";

export { DEMO_ACCOUNTS } from "./seed";
export { getDemoVerificationToken } from "./auth";

/** Restores the seed data (users, facilities, bookings) and signs out. */
export function resetDemoData(): void {
  resetState();
}
