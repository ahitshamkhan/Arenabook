/** Mock of Feature 1 (Accounts) and PATCH /auth/me (Feature 12). */
import type {
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  UpdateProfileInput,
  User,
  VerifyEmailInput,
} from "@/lib/api/models";

import { loadState, saveState, type MockState, type MockUser } from "./db";
import { Issues, fail, handle, iso, newId, requireUser } from "./http";
import { NO_VERIFICATION } from "./seed";

const MAX_FAILED_LOGINS = 5;
const FAILED_LOGIN_WINDOW_MS = 15 * 60_000;
const VERIFICATION_TTL_MS = 24 * 60 * 60_000;
const CODE_TTL_MS = 10 * 60_000;
const MAX_CODE_ATTEMPTS = 5;
const MAX_RESENDS = 5;
const RESEND_WINDOW_MS = 60 * 60_000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** E.164 Pakistani mobile: +92 then 10 digits starting with 3. */
const PHONE_RE = /^\+923\d{9}$/;

/** Assumed password policy; WEAK_PASSWORD lists whichever of these fail. */
export const PASSWORD_REQUIREMENTS: { text: string; test: (p: string) => boolean }[] = [
  { text: "At least 8 characters", test: (p) => p.length >= 8 },
  { text: "At least one uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { text: "At least one lowercase letter", test: (p) => /[a-z]/.test(p) },
  { text: "At least one number", test: (p) => /\d/.test(p) },
];

function toUser(u: MockUser): User {
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    email_verified: u.email_verified,
    created_at: u.created_at,
  };
}

function byEmail(state: MockState, email: string): MockUser | undefined {
  const wanted = email.trim().toLowerCase();
  return state.users.find((u) => u.email.toLowerCase() === wanted);
}

/** New link token and 6-digit code; both replace the previous ones. */
function issueVerification(user: MockUser, now: Date): void {
  user.verification_token = crypto.getRandomValues(new Uint32Array(4)).join("");
  user.verification_expires_at = iso(new Date(now.getTime() + VERIFICATION_TTL_MS));
  user.verification_code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  user.verification_code_expires_at = iso(new Date(now.getTime() + CODE_TTL_MS));
  user.verification_code_attempts = 0;
  // Mirrors the backend dev note: the "email" is printed to the console.
  console.info(`[mock email] OTP for ${user.email}: ${user.verification_code}`);
  console.info(
    `[mock email] Verify ${user.email}: ${window.location.origin}/verify-email?token=${user.verification_token}`,
  );
}

function validateProfile(issues: Issues, body: Partial<UpdateProfileInput>) {
  const full_name = issues.requireText("full_name", body.full_name, 120);
  const phone = issues.requireText("phone", body.phone, 20);
  if (phone && !PHONE_RE.test(phone)) {
    issues.add(["phone"], "Enter a Pakistani mobile number, e.g. +923001234567");
  }
  return { full_name, phone };
}

export function register(body: RegisterInput): Promise<User> {
  return handle((state, now) => {
    const issues = new Issues();
    const { full_name, phone } = validateProfile(issues, body);
    const email = issues.requireText("email", body.email, 254).toLowerCase();
    if (email && !EMAIL_RE.test(email)) {
      issues.add(["email"], "value is not a valid email address");
    }
    const password = typeof body.password === "string" ? body.password : "";
    if (!password) issues.add(["password"], "Field required", "missing");
    issues.throwIfAny();

    const failing = PASSWORD_REQUIREMENTS.filter((r) => !r.test(password)).map((r) => r.text);
    if (failing.length) {
      fail(422, "WEAK_PASSWORD", "Choose a stronger password.", { requirements: failing });
    }
    if (byEmail(state, email)) {
      fail(409, "EMAIL_TAKEN", "An account with this email already exists.");
    }

    const user: MockUser = {
      id: newId(),
      full_name,
      email,
      phone,
      role: "USER",
      email_verified: false,
      created_at: iso(now),
      password,
      ...NO_VERIFICATION,
    };
    issueVerification(user, now);
    state.users.push(user);
    return toUser(user);
  });
}

/** Takes {token} or {email, code}. */
export function verifyEmail(body: VerifyEmailInput): Promise<User> {
  return handle((state, now) => {
    if (body.token === undefined) return verifyCode(state, now, body.email, body.code);
    const token = typeof body.token === "string" ? body.token : "";
    const user = token ? state.users.find((u) => u.verification_token === token) : undefined;
    const expired = !user?.verification_expires_at || new Date(user.verification_expires_at) <= now;
    if (!user || expired) {
      fail(400, "INVALID_TOKEN", "This verification link is invalid, has expired or was already used.");
    }
    user.email_verified = true;
    user.verification_token = null;
    user.verification_expires_at = null;
    return toUser(user);
  });
}

/** INVALID_CODE covers every case, so it never reveals whether the email exists. */
function verifyCode(state: MockState, now: Date, email: string, code: string): User {
  const invalid = () => fail(400, "INVALID_CODE", "This code is incorrect or has expired.");
  if (typeof email !== "string" || typeof code !== "string") {
    new Issues().add([], "Send either a token, or an email and a code").throwIfAny();
  }
  const user = byEmail(state, email);
  const expires = user?.verification_code_expires_at;
  if (!user?.verification_code || !expires || new Date(expires) <= now) return invalid();

  if (user.verification_code !== code) {
    user.verification_code_attempts += 1;
    const dead = user.verification_code_attempts >= MAX_CODE_ATTEMPTS;
    if (dead) user.verification_code = null;
    // handle() saves only on success, but a wrong guess must still count.
    saveState(state);
    if (dead) fail(429, "TOO_MANY_ATTEMPTS", "Too many incorrect codes. Please request a new one.");
    return invalid();
  }
  user.email_verified = true;
  user.verification_code = null;
  user.verification_code_expires_at = null;
  return toUser(user);
}

/** Counts every request, known email or not, so the limit doesn't reveal accounts either. */
function countResend(state: MockState, now: Date, email: string): void {
  const key = email.trim().toLowerCase();
  const recent = (state.verification_resends[key] ?? []).filter((t) => now.getTime() - t < RESEND_WINDOW_MS);
  if (recent.length >= MAX_RESENDS) {
    fail(429, "TOO_MANY_ATTEMPTS", "Too many verification emails requested. Please try again later.", {
      retry_after_seconds: Math.ceil((recent[0] + RESEND_WINDOW_MS - now.getTime()) / 1000),
    });
  }
  state.verification_resends[key] = [...recent, now.getTime()];
}

/** Same answer whether or not the account exists. A new link and code replace the old ones. */
export function resendVerification(body: ResendVerificationInput): Promise<void> {
  return handle((state, now) => {
    const user = typeof body.email === "string" ? byEmail(state, body.email) : undefined;
    if (typeof body.email === "string") countResend(state, now, body.email);
    if (user && !user.email_verified) issueVerification(user, now);
    return undefined;
  });
}

export function login(body: LoginInput): Promise<User> {
  return handle((state, now) => {
    const issues = new Issues();
    const email = issues.requireText("email", body.email, 254).toLowerCase();
    if (typeof body.password !== "string" || !body.password) {
      issues.add(["password"], "Field required", "missing");
    }
    issues.throwIfAny();

    const recent = (state.login_failures[email] ?? []).filter(
      (t) => now.getTime() - t < FAILED_LOGIN_WINDOW_MS,
    );
    if (recent.length >= MAX_FAILED_LOGINS) {
      fail(429, "TOO_MANY_ATTEMPTS", "Too many sign-in attempts. Please wait 15 minutes and try again.");
    }

    const user = byEmail(state, email);
    if (!user || user.password !== body.password) {
      // handle() saves only on success, but a failed attempt must still count.
      state.login_failures[email] = [...recent, now.getTime()];
      saveState(state);
      fail(401, "INVALID_CREDENTIALS", "Incorrect email or password.");
    }
    if (!user.email_verified) {
      fail(403, "EMAIL_NOT_VERIFIED", "Please verify your email before signing in.");
    }
    delete state.login_failures[email];
    state.session_user_id = user.id;
    return toUser(user);
  });
}

export function logout(): Promise<void> {
  return handle((state) => {
    state.session_user_id = null;
    return undefined;
  });
}

export function me(): Promise<User> {
  return handle((state) => toUser(requireUser(state)));
}

export function updateMe(body: UpdateProfileInput): Promise<User> {
  return handle((state) => {
    const user = requireUser(state);
    const issues = new Issues();
    const { full_name, phone } = validateProfile(issues, body);
    issues.throwIfAny();
    user.full_name = full_name;
    user.phone = phone;
    return toUser(user);
  });
}

/** Demo shortcut: the current verification token for an email (mock mode only). */
export function getDemoVerificationToken(email: string): string | null {
  return byEmail(loadState(), email)?.verification_token ?? null;
}
