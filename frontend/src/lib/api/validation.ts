/** Pure helpers for reading contract error details in forms. */
import { ApiError } from "./errors";
import type { ValidationIssue } from "./models";

function isIssue(value: unknown): value is ValidationIssue {
  const v = value as ValidationIssue;
  return !!v && Array.isArray(v.loc) && typeof v.msg === "string";
}

/**
 * 422 VALIDATION_ERROR -> { field: message }. The field is the loc after
 * "body"/"query", joined with dots (["body","hours",0,"opens_at"] -> "hours.0.opens_at").
 * The first message per field wins. Anything else -> {}.
 */
export function fieldErrorsFrom(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError) || err.code !== "VALIDATION_ERROR") return {};
  const issues = Array.isArray(err.details.errors) ? err.details.errors.filter(isIssue) : [];
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const loc = issue.loc[0] === "body" || issue.loc[0] === "query" ? issue.loc.slice(1) : issue.loc;
    const key = loc.join(".");
    if (key && !out[key]) out[key] = issue.msg;
  }
  return out;
}

/** WEAK_PASSWORD details.requirements as strings, else []. */
export function passwordRequirementsFrom(err: unknown): string[] {
  if (!(err instanceof ApiError) || err.code !== "WEAK_PASSWORD") return [];
  const list = err.details.requirements;
  return Array.isArray(list) ? list.filter((r): r is string => typeof r === "string") : [];
}

/** 429 details.retry_after_seconds as a positive number, else null. */
export function retryAfterSecondsFrom(err: unknown): number | null {
  if (!(err instanceof ApiError) || err.status !== 429) return null;
  const seconds = err.details.retry_after_seconds;
  return typeof seconds === "number" && seconds > 0 ? seconds : null;
}

/** Only same-site paths are allowed after login (blocks open redirects like //evil.com). */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}
