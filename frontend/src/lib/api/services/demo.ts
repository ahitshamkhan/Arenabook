/** Mock-mode-only demo helpers. Safe no-ops when talking to the real API. */
import { USE_MOCKS } from "../config";

const mock = () => import("../mocks");

/** Restores the seed data and signs out. */
export async function resetDemoData(): Promise<void> {
  if (USE_MOCKS) (await mock()).resetDemoData();
}

/** Raises a court's rates so an open review page gets PRICE_CHANGED. */
export async function simulatePriceChange(courtId: string | null) {
  return USE_MOCKS ? (await mock()).simulatePriceChange(courtId) : null;
}

/** Moves confirmed sessions into the past; returns how many. */
export async function finishConfirmedSessions(): Promise<number> {
  return USE_MOCKS ? (await mock()).finishConfirmedSessions() : 0;
}

/** Ends every live hold; returns how many. */
export async function expirePendingHolds(): Promise<number> {
  return USE_MOCKS ? (await mock()).expirePendingHolds() : 0;
}

/** Current verification token for an email, so the demo can skip the inbox. */
export async function getDemoVerificationToken(email: string): Promise<string | null> {
  return USE_MOCKS ? (await mock()).getDemoVerificationToken(email) : null;
}
