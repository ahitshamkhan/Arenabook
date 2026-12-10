"use client";

// Client component: the session lives in an httpOnly cookie the browser sends,
// so the signed-in user is loaded in the browser (GET /auth/me) and shared
// through React context, which only works in client components.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { ApiError } from "@/lib/api/errors";
import type { LoginInput, RegisterInput, UpdateProfileInput, User } from "@/lib/api/models";
import * as auth from "@/lib/api/services/auth";

/**
 * loading: first /auth/me in flight. error: it failed for a reason other
 * than 401 (backend down), so we don't know who is signed in.
 */
export type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  /** Set when status is "error". */
  error: unknown;
  /** True right after logout(), so route guards don't bounce to /login while the caller navigates to /. */
  signedOutByUser: boolean;
  login: (input: LoginInput) => Promise<User>;
  /** Creates an unverified account; does not sign in. */
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  /** PATCH /auth/me. The saved user replaces the current one, so the header updates too. */
  updateProfile: (input: UpdateProfileInput) => Promise<User>;
  /** Re-reads /auth/me. Resolves with the user, or null when signed out. */
  refresh: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type State = { user: User | null; status: AuthStatus; error: unknown; signedOutByUser: boolean };

const signedIn = (user: User): State => ({
  user,
  status: "authenticated",
  error: null,
  signedOutByUser: false,
});

function stateFromMe(result: { user: User } | { error: unknown }): State {
  if ("user" in result) return signedIn(result.user);
  if (result.error instanceof ApiError && result.error.status === 401) {
    return { user: null, status: "unauthenticated", error: null, signedOutByUser: false };
  }
  return { user: null, status: "error", error: result.error, signedOutByUser: false };
}

async function loadMe(signal?: AbortSignal): Promise<{ user: User } | { error: unknown }> {
  try {
    return { user: await auth.getMe({ signal }) };
  } catch (error) {
    return { error };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({
    user: null,
    status: "loading",
    error: null,
    signedOutByUser: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    loadMe(controller.signal).then((result) => {
      if (!controller.signal.aborted) setState(stateFromMe(result));
    });
    return () => controller.abort();
  }, []);

  const refresh = useCallback(async () => {
    setState((s) => (s.status === "error" ? { ...s, status: "loading" } : s));
    const next = stateFromMe(await loadMe());
    setState(next);
    return next.user;
  }, []);

  const login = useCallback(async (input: LoginInput) => {
    const user = await auth.login(input);
    setState(signedIn(user));
    return user;
  }, []);

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const user = await auth.updateMe(input);
    setState(signedIn(user));
    return user;
  }, []);

  const register = useCallback((input: RegisterInput) => auth.register(input), []);

  const logout = useCallback(async () => {
    await auth.logout();
    setState({ user: null, status: "unauthenticated", error: null, signedOutByUser: true });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, login, register, logout, updateProfile, refresh }),
    [state, login, register, logout, updateProfile, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>.");
  return value;
}

/** Where a user lands after signing in when there is no ?next=. */
export function homePathFor(user: Pick<User, "role">): string {
  return user.role === "ADMIN" ? "/admin" : "/dashboard";
}
