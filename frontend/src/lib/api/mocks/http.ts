/**
 * Plumbing shared by mock handlers: latency, contract-shaped errors,
 * session checks, pagination and ids. Mock errors are real ApiError
 * instances, so the UI cannot tell them from the backend's.
 */
import { ApiError } from "@/lib/api/errors";
import type { Role, ValidationIssue } from "@/lib/api/models";
import type { Paginated } from "@/lib/api/types";
import { toIsoUtc } from "@/lib/time";

import { loadState, saveState, type MockState, type MockUser } from "./db";
import { sweepExpiredHolds } from "./rules";

/** 300-600 ms so loading states are visible. */
function delay(): Promise<void> {
  const ms = 300 + Math.floor(Math.random() * 301);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs one mock request: waits, loads state, applies the handler, saves, and
 * returns a deep copy so callers can never mutate the database. Changes are
 * saved only when the handler succeeds, like a database transaction.
 */
export async function handle<T>(fn: (state: MockState, now: Date) => T): Promise<T> {
  await delay();
  const state = loadState();
  const now = new Date();
  sweepExpiredHolds(state, now);
  const result = fn(state, now);
  saveState(state);
  return result === undefined ? result : (structuredClone(result) as T);
}

export function fail(
  status: number,
  code: string,
  message: string,
  details: Record<string, unknown> = {},
): never {
  throw new ApiError(status, code, message, details);
}

/** 422 VALIDATION_ERROR with FastAPI-style details.errors. */
export function failValidation(errors: ValidationIssue[]): never {
  fail(422, "VALIDATION_ERROR", "Some details need fixing.", { errors });
}

/** Collects validation issues, then throws once if there are any. */
export class Issues {
  private list: ValidationIssue[] = [];

  /** root is the first loc entry, as FastAPI reports it: "body" or "query". */
  constructor(private readonly root: "body" | "query" = "body") {}

  add(loc: (string | number)[], msg: string, type = "value_error"): this {
    this.list.push({ loc: [this.root, ...loc], msg, type });
    return this;
  }

  /** Adds "Field required" when value is missing or blank. Returns the trimmed value. */
  requireText(field: string, value: unknown, max = 200): string {
    if (typeof value !== "string" || !value.trim()) {
      this.add([field], "Field required", "missing");
      return "";
    }
    if (value.trim().length > max) {
      this.add([field], `String should have at most ${max} characters`, "string_too_long");
    }
    return value.trim();
  }

  /** Optional text: non-strings count as an error, blank is allowed. */
  optionalText(field: string, value: unknown, max = 2000): string {
    if (value === undefined || value === null) return "";
    if (typeof value !== "string") {
      this.add([field], "Input should be a valid string", "string_type");
      return "";
    }
    if (value.trim().length > max) {
      this.add([field], `String should have at most ${max} characters`, "string_too_long");
    }
    return value.trim();
  }

  throwIfAny(): void {
    if (this.list.length) failValidation(this.list);
  }
}

export function currentUser(state: MockState): MockUser | null {
  return state.users.find((u) => u.id === state.session_user_id) ?? null;
}

/** 401 NOT_AUTHENTICATED when there is no session. */
export function requireUser(state: MockState): MockUser {
  const user = currentUser(state);
  if (!user) fail(401, "NOT_AUTHENTICATED", "Please sign in to continue.");
  return user;
}

/** 403 FORBIDDEN when signed in with the wrong role. */
export function requireRole(state: MockState, role: Role): MockUser {
  const user = requireUser(state);
  if (user.role !== role) fail(403, "FORBIDDEN", "You don't have permission to do that.");
  return user;
}

export function notFound(what = "That item"): never {
  fail(404, "NOT_FOUND", `${what} was not found.`);
}

/** Applies ?page&page_size. Defaults 1 and 20; page_size max 100. */
export function paginate<T>(items: T[], page = 1, pageSize = 20): Paginated<T> {
  const issues = new Issues("query");
  if (!Number.isInteger(page) || page < 1) {
    issues.add(["page"], "Input should be greater than or equal to 1");
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    issues.add(["page_size"], "Input should be between 1 and 100");
  }
  issues.throwIfAny();
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, page_size: pageSize };
}

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // randomUUID needs a secure context; fall back to getRandomValues (RFC 4122 v4).
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const iso = toIsoUtc;
