/** Mock-mode-only demo helpers. Safe no-ops when talking to the real API. */
import { USE_MOCKS } from "../config";

const mock = () => import("../mocks");

/** Restores the seed data and signs out. */
export async function resetDemoData(): Promise<void> {
  if (USE_MOCKS) (await mock()).resetDemoData();
}

/** Current verification token for an email, so the demo can skip the inbox. */
export async function getDemoVerificationToken(email: string): Promise<string | null> {
  return USE_MOCKS ? (await mock()).getDemoVerificationToken(email) : null;
}
