/**
 * In-browser mock database, persisted in localStorage so a demo survives
 * reloads. Records hold server-side fields (password, tokens, owner ids)
 * that the handlers strip before responding.
 */
import type {
  BookingStatus,
  Facility,
  HoursDay,
  PriceLine,
  User,
} from "@/lib/api/models";
import type { Money } from "@/lib/api/types";

import { createSeed } from "./seed";

export type MockUser = User & {
  password: string;
  /** Current email verification token; null once verified. Older tokens stop working. */
  verification_token: string | null;
  /** The token stops working 24 hours after it was sent. */
  verification_expires_at: string | null;
  /** Current 6-digit code; null once used, or after too many wrong guesses. */
  verification_code: string | null;
  verification_code_expires_at: string | null;
  /** Wrong guesses at the current code. */
  verification_code_attempts: number;
};

/** Facility with every court (active or not) and its owning admin. */
export type MockFacility = Facility & { admin_id: string };

export type MockBooking = {
  id: string;
  status: BookingStatus;
  user_id: string;
  facility_id: string;
  court_id: string;
  start_at: string;
  end_at: string;
  price_lines: PriceLine[];
  total: Money;
  hold_expires_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type MockState = {
  version: number;
  users: MockUser[];
  facilities: MockFacility[];
  /** Court-specific hours; a court without an entry uses its facility hours. */
  court_schedules: Record<string, HoursDay[]>;
  bookings: MockBooking[];
  /** Stands in for the httpOnly session cookie. */
  session_user_id: string | null;
  /** Failed login timestamps (ms) per lower-cased email, for TOO_MANY_ATTEMPTS. */
  login_failures: Record<string, number[]>;
  /** Resend request timestamps (ms) per lower-cased email, for TOO_MANY_ATTEMPTS. */
  verification_resends: Record<string, number[]>;
};

/** Bump when the seed or shape changes: older saved data is replaced by the new seed. */
export const STATE_VERSION = 4;
const STORAGE_KEY = "arenabook.mock-db";

// Fallback store when localStorage is unavailable (server render, private mode).
let memoryState: MockState | null = null;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadState(): MockState {
  const store = storage();
  const raw = store?.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as MockState;
      if (parsed.version === STATE_VERSION) return parsed;
    } catch {
      // Corrupt data: fall through and reseed.
    }
  }
  if (!store && memoryState) return memoryState;
  const seeded = createSeed(new Date());
  saveState(seeded);
  return seeded;
}

export function saveState(state: MockState): void {
  const store = storage();
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(state));
      return;
    } catch {
      // Quota or privacy mode: keep it in memory for this tab.
    }
  }
  memoryState = state;
}

/** Wipes every change and restores the seed (also signs out). */
export function resetState(): void {
  memoryState = null;
  saveState(createSeed(new Date()));
}
