/** Feature 1 (Accounts) and PATCH /auth/me (Feature 12). */
import { get, patch, post } from "../client";
import { USE_MOCKS as ANY_MOCKS, usesMock } from "../config";
import { ApiError } from "../errors";
import type {
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  UpdateProfileInput,
  User,
  VerifyEmailInput,
} from "../models";

// Loaded only in mock mode, so the mock never ships on the real-API path.
const mock = () => import("../mocks/auth");
const USE_MOCKS = usesMock("auth");

/**
 * Mixed mode: auth is real but other areas are mocked, so the mock database
 * must follow the real session (see mocks/session.ts).
 */
const SYNC_MOCK_SESSION = ANY_MOCKS && !USE_MOCKS;
const mockSession = () => import("../mocks/session");

async function synced(user: User): Promise<User> {
  if (SYNC_MOCK_SESSION) (await mockSession()).adoptRealUser(user);
  return user;
}

async function clearSynced(): Promise<void> {
  if (SYNC_MOCK_SESSION) (await mockSession()).clearMockSession();
}

/** 201 User (role USER, unverified). 409 EMAIL_TAKEN, 422 WEAK_PASSWORD / VALIDATION_ERROR. */
export async function register(body: RegisterInput): Promise<User> {
  return USE_MOCKS ? (await mock()).register(body) : post<User>("/auth/register", body);
}

/**
 * Verifies by link token or by email + code. 200 User; does not sign in.
 * Token: 400 INVALID_TOKEN. Code: 400 INVALID_CODE (wrong or expired), or
 * 429 TOO_MANY_ATTEMPTS on the 5th wrong code, which then needs a resend.
 */
export async function verifyEmail(body: VerifyEmailInput): Promise<User> {
  return USE_MOCKS ? (await mock()).verifyEmail(body) : post<User>("/auth/verify-email", body);
}

/**
 * Sends a new link and code; older ones stop working. 204 whether or not the
 * account exists. 429 TOO_MANY_ATTEMPTS with details.retry_after_seconds after
 * 5 requests for one email in an hour.
 */
export async function resendVerification(body: ResendVerificationInput): Promise<void> {
  return USE_MOCKS
    ? (await mock()).resendVerification(body)
    : post<void>("/auth/resend-verification", body);
}

/** 200 User and a session cookie. 401 INVALID_CREDENTIALS, 403 EMAIL_NOT_VERIFIED, 429 TOO_MANY_ATTEMPTS. */
export async function login(body: LoginInput): Promise<User> {
  return USE_MOCKS ? (await mock()).login(body) : synced(await post<User>("/auth/login", body));
}

/** 204, cookie cleared. */
export async function logout(): Promise<void> {
  if (USE_MOCKS) return (await mock()).logout();
  try {
    await post<void>("/auth/logout");
  } finally {
    await clearSynced();
  }
}

/** 200 User, or 401 NOT_AUTHENTICATED when there is no session. */
export async function getMe(options?: { signal?: AbortSignal }): Promise<User> {
  if (USE_MOCKS) return (await mock()).me();
  try {
    return await synced(await get<User>("/auth/me", options));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await clearSynced();
    throw error;
  }
}

/** 200 User. */
export async function updateMe(body: UpdateProfileInput): Promise<User> {
  return USE_MOCKS ? (await mock()).updateMe(body) : synced(await patch<User>("/auth/me", body));
}
