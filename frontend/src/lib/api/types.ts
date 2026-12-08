/**
 * Hand-written types mirroring the ADR-003 API contract.
 * Field names stay snake_case to match the wire format exactly.
 *
 * TODO: once the backend publishes an OpenAPI schema we may generate these
 * (e.g. with openapi-typescript) instead of maintaining them by hand.
 */

/** ISO 8601 timestamp in UTC, e.g. "2026-12-09T14:30:00Z". */
export type IsoDateTime = string;

/** Money is always a decimal string, never a float: {"amount": "1500.00", "currency": "PKR"}. */
export type Money = {
  amount: string;
  currency: "PKR";
};

/** Every list endpoint returns this envelope. */
export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

/** Machine-readable error code, e.g. "SLOT_TAKEN". */
export type ApiErrorCode = string;

/** Every non-2xx response body: {"error": {"code", "message", "details"}}. */
export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    details: Record<string, unknown>;
  };
};

/** Status codes ADR-003 allows the API to return on error. */
export type ApiErrorStatus = 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500;
