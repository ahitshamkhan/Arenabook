/** Feature 8: availability and price quotes. */
import { get, post } from "../client";
import { usesMock } from "../config";
import type { Availability, DurationMinutes, LocalDate, Quote, QuoteInput } from "../models";

const mock = () => import("../mocks/availability");
const USE_MOCKS = usesMock("availability");

/** Slots start on the hour and half hour. */
export async function getAvailability(
  courtId: string,
  date: LocalDate,
  durationMinutes: DurationMinutes,
): Promise<Availability> {
  return USE_MOCKS
    ? (await mock()).getAvailability(courtId, date, durationMinutes)
    : get<Availability>(`/courts/${encodeURIComponent(courtId)}/availability`, {
        query: { date, duration_minutes: durationMinutes },
      });
}

/** 409 SLOT_UNAVAILABLE when the slot can't be booked. */
export async function getQuote(courtId: string, body: QuoteInput): Promise<Quote> {
  return USE_MOCKS
    ? (await mock()).getQuote(courtId, body)
    : post<Quote>(`/courts/${encodeURIComponent(courtId)}/quote`, body);
}
