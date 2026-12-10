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
 * When "true", every service calls the in-browser mock backend
 * (src/lib/api/mocks) instead of the real API. Inlined at build time.
 */
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
