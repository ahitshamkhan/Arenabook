/** Dev default, matching .env.example. */
export const DEFAULT_API_URL = "http://localhost:8000/api/v1";

/** Trims whitespace and trailing slashes so paths can always start with "/". */
export function normalizeBaseUrl(value: string | undefined): string {
  const trimmed = (value ?? "").trim().replace(/\/+$/, "");
  return trimmed || DEFAULT_API_URL;
}

/**
 * Base URL of the ArenaBook API. NEXT_PUBLIC_* is inlined at build time,
 * so changing it requires a rebuild.
 */
export const API_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL);

/**
 * When "true", services call the in-browser mock backend (src/lib/api/mocks)
 * instead of the real API, except the areas listed in NEXT_PUBLIC_REAL_API.
 * Inlined at build time.
 */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

/** Service areas, one per file in services/. */
export const API_AREAS = [
  "auth",
  "facilities",
  "admin-facilities",
  "availability",
  "bookings",
  "admin-bookings",
] as const;
export type ApiArea = (typeof API_AREAS)[number];

/** Parses a comma-separated area list such as "auth,facilities". Unknown names are ignored. */
export function parseRealAreas(value: string | undefined): Set<ApiArea> {
  const names = (value ?? "").split(",").map((n) => n.trim().toLowerCase());
  return new Set(API_AREAS.filter((area) => names.includes(area)));
}

/**
 * Mixed mode: with NEXT_PUBLIC_USE_MOCKS=true, the areas listed here call the
 * real API and the rest stay on mocks, e.g. NEXT_PUBLIC_REAL_API=auth.
 * Ignored when mocks are off (then everything is real).
 */
export const REAL_AREAS = parseRealAreas(process.env.NEXT_PUBLIC_REAL_API);

/** True when this area's service should call the mock backend. */
export function usesMock(area: ApiArea): boolean {
  return USE_MOCKS && !REAL_AREAS.has(area);
}
