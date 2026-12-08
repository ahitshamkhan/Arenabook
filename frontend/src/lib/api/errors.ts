import type { ApiErrorBody } from "./types";

/** Fallback codes for failures the API never described itself. */
export const UNKNOWN_ERROR = "UNKNOWN_ERROR";
export const NETWORK_ERROR = "NETWORK_ERROR";

/**
 * Error thrown for every failed API call.
 * status is the HTTP status, or 0 when the request never got a response.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError(): boolean {
    return this.code === NETWORK_ERROR;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when value matches ADR-003: {"error": {"code": string, "message": string, "details"?: object}}. */
export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isPlainObject(value) || !isPlainObject(value.error)) return false;
  const { code, message, details } = value.error;
  return (
    typeof code === "string" &&
    code.length > 0 &&
    typeof message === "string" &&
    (details === undefined || isPlainObject(details))
  );
}

/** Parses JSON without throwing; returns undefined for empty or invalid text. */
export function safeJsonParse(text: string): unknown {
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Builds an ApiError from a non-2xx response's status and raw body text.
 * Pure: no fetch, no Response object, so it can be unit tested directly.
 * Bodies not in ADR-003 shape (HTML error pages, empty bodies, other JSON)
 * become UNKNOWN_ERROR.
 */
export function apiErrorFromResponse(status: number, bodyText: string): ApiError {
  const body = safeJsonParse(bodyText);
  if (isApiErrorBody(body)) {
    const { code, message, details } = body.error;
    return new ApiError(status, code, message, details ?? {});
  }
  return new ApiError(
    status,
    UNKNOWN_ERROR,
    `Request failed with status ${status}`,
  );
}

/** ApiError for a request that never got a response (server down, DNS, CORS, offline). */
export function networkError(cause?: unknown): ApiError {
  const reason = cause instanceof Error ? cause.message : undefined;
  return new ApiError(
    0,
    NETWORK_ERROR,
    reason ? `Network request failed: ${reason}` : "Network request failed",
  );
}

const STATUS_MESSAGES: Record<number, string> = {
  400: "That request wasn't valid. Please check and try again.",
  401: "Please sign in to continue.",
  403: "You don't have permission to do that.",
  404: "We couldn't find what you were looking for.",
  409: "That conflicts with a recent change. Please refresh and try again.",
  422: "Some details need fixing. Please check the form and try again.",
  429: "Too many requests. Please wait a moment and try again.",
};

const GENERIC_MESSAGE = "Something went wrong. Please try again.";

/**
 * Turns any thrown value into a message safe to show users.
 * - Network failures get a "can't reach the server" message.
 * - 5xx and responses without an ADR-003 body get a generic message
 *   (server internals are never shown).
 * - Otherwise the API's own message is used: ADR-003 messages are written for users.
 */
export function getErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === NETWORK_ERROR) {
      return "Can't reach the server. Check your connection and try again.";
    }
    if (err.status >= 500) {
      return "The server ran into a problem. Please try again shortly.";
    }
    if (err.code === UNKNOWN_ERROR || !err.message.trim()) {
      return STATUS_MESSAGES[err.status] ?? GENERIC_MESSAGE;
    }
    return err.message;
  }
  return GENERIC_MESSAGE;
}
