/** Pure helpers for the 409s of Features 10 and 11. */
import { isValidAmount } from "@/lib/money";

import { ApiError } from "./errors";
import { BOOKING_STATUS_LABELS } from "./labels";
import type { BookingStatus, Quote } from "./models";

export function hasCode(err: unknown, ...codes: string[]): err is ApiError {
  return err instanceof ApiError && codes.includes(err.code);
}

/** PRICE_CHANGED details.quote, or null when it is missing or unusable. */
export function changedQuoteFrom(err: unknown): Quote | null {
  if (!hasCode(err, "PRICE_CHANGED")) return null;
  const quote = err.details.quote as Partial<Quote> | undefined;
  const ok = !!quote && Array.isArray(quote.price_lines) && isValidAmount(quote.total?.amount);
  return ok ? (quote as Quote) : null;
}

/** INVALID_STATE details.current_status, or null when it is missing or unknown. */
export function currentStatusFrom(err: unknown): BookingStatus | null {
  if (!hasCode(err, "INVALID_STATE")) return null;
  const status = err.details.current_status;
  return typeof status === "string" && status in BOOKING_STATUS_LABELS ? (status as BookingStatus) : null;
}

/** Toast text after a 409 INVALID_STATE. */
export function bookingChangedMessage(status: BookingStatus | null): string {
  return status
    ? `This booking changed: now ${BOOKING_STATUS_LABELS[status].toLowerCase()}`
    : "This booking changed. Showing the latest status.";
}
