/** Feature 1 (Accounts) and PATCH /auth/me (Feature 12). */
import { get, patch, post } from "../client";
import { USE_MOCKS } from "../config";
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

/** 201 User (role USER, unverified). 409 EMAIL_TAKEN, 422 WEAK_PASSWORD / VALIDATION_ERROR. */
export async function register(body: RegisterInput): Promise<User> {
  return USE_MOCKS ? (await mock()).register(body) : post<User>("/auth/register", body);
}

/** 200 User. 400 INVALID_TOKEN. */
export async function verifyEmail(body: VerifyEmailInput): Promise<User> {
  return USE_MOCKS ? (await mock()).verifyEmail(body) : post<User>("/auth/verify-email", body);
}

/** Always 204, whether or not the account exists. */
export async function resendVerification(body: ResendVerificationInput): Promise<void> {
  return USE_MOCKS
    ? (await mock()).resendVerification(body)
    : post<void>("/auth/resend-verification", body);
}

/** 200 User and a session cookie. 401 INVALID_CREDENTIALS, 403 EMAIL_NOT_VERIFIED, 429 TOO_MANY_ATTEMPTS. */
export async function login(body: LoginInput): Promise<User> {
  return USE_MOCKS ? (await mock()).login(body) : post<User>("/auth/login", body);
}

/** 204, cookie cleared. */
export async function logout(): Promise<void> {
  return USE_MOCKS ? (await mock()).logout() : post<void>("/auth/logout");
}

/** 200 User, or 401 NOT_AUTHENTICATED when there is no session. */
export async function getMe(options?: { signal?: AbortSignal }): Promise<User> {
  return USE_MOCKS ? (await mock()).me() : get<User>("/auth/me", options);
}

/** 200 User. */
export async function updateMe(body: UpdateProfileInput): Promise<User> {
  return USE_MOCKS ? (await mock()).updateMe(body) : patch<User>("/auth/me", body);
}
