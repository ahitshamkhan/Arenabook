import { API_URL } from "./config";
import { apiErrorFromResponse, networkError } from "./errors";

export type QueryValue = string | number | boolean | null | undefined;

export type ApiFetchOptions = Omit<RequestInit, "body" | "method" | "credentials"> & {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Serialized with JSON.stringify. Keys must already be snake_case (ADR-003). */
  body?: unknown;
  /** Appended as a query string; null and undefined values are skipped. */
  query?: Record<string, QueryValue>;
};

/**
 * Joins the base URL, path and query string. Pure.
 * buildUrl("http://x/api/v1", "/health", { page: 2 }) -> "http://x/api/v1/health?page=2"
 */
export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, QueryValue>,
): string {
  const base = baseUrl.replace(/\/+$/, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) params.append(key, String(value));
  }
  const qs = params.toString();
  return `${base}${cleanPath}${qs ? `?${qs}` : ""}`;
}

/** Builds request headers: always Accept JSON, Content-Type only when a body is sent. Pure. */
export function buildHeaders(init: HeadersInit | undefined, hasBody: boolean): Headers {
  const headers = new Headers(init);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

/**
 * Parses a 2xx body. 204 and empty bodies return undefined. Pure.
 * A 2xx body that isn't JSON is a contract violation, so it throws.
 */
export function parseSuccessBody<T>(status: number, bodyText: string): T {
  if (status === 204 || !bodyText.trim()) return undefined as T;
  try {
    return JSON.parse(bodyText) as T;
  } catch {
    throw apiErrorFromResponse(status, "");
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

/**
 * Calls the ArenaBook API.
 * - Always sends cookies (credentials: "include").
 * - Resolves with the parsed JSON, or undefined for 204.
 * - Rejects with ApiError for any non-2xx response or network failure.
 *   Aborts (AbortController) are rethrown unchanged so callers can ignore them.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { method = "GET", body, query, headers, ...init } = options;
  const hasBody = body !== undefined;

  let response: Response;
  try {
    response = await fetch(buildUrl(API_URL, path, query), {
      ...init,
      method,
      credentials: "include",
      headers: buildHeaders(headers, hasBody),
      body: hasBody ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw networkError(err);
  }

  let text: string;
  try {
    text = await response.text();
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw networkError(err);
  }

  if (!response.ok) throw apiErrorFromResponse(response.status, text);
  return parseSuccessBody<T>(response.status, text);
}

type BodylessOptions = Omit<ApiFetchOptions, "method" | "body">;
type BodyOptions = BodylessOptions;

export const get = <T>(path: string, options?: BodylessOptions) =>
  apiFetch<T>(path, { ...options, method: "GET" });

export const post = <T>(path: string, body?: unknown, options?: BodyOptions) =>
  apiFetch<T>(path, { ...options, method: "POST", body });

export const put = <T>(path: string, body?: unknown, options?: BodyOptions) =>
  apiFetch<T>(path, { ...options, method: "PUT", body });

export const patch = <T>(path: string, body?: unknown, options?: BodyOptions) =>
  apiFetch<T>(path, { ...options, method: "PATCH", body });

/** DELETE. Named del because delete is a reserved word. */
export const del = <T = undefined>(path: string, options?: BodylessOptions) =>
  apiFetch<T>(path, { ...options, method: "DELETE" });
