/**
 * Mixed mode (NEXT_PUBLIC_REAL_API includes "auth" while other areas stay on
 * mocks): the real backend owns login, so the mock database copies the real
 * signed-in user and treats them as its session user. That way mock bookings
 * and admin screens belong to the real account.
 */
import type { User } from "@/lib/api/models";

import { loadState, saveState } from "./db";

/**
 * Makes the real user the mock session user. A seeded account with the same
 * email (e.g. admin@arenabook.pk) is taken over, keeping its facilities and
 * bookings under the real id.
 */
export function adoptRealUser(user: User): void {
  const state = loadState();
  const email = user.email.toLowerCase();
  const existing =
    state.users.find((u) => u.id === user.id) ??
    state.users.find((u) => u.email.toLowerCase() === email);

  if (existing) {
    const oldId = existing.id;
    if (oldId !== user.id) {
      for (const f of state.facilities) if (f.admin_id === oldId) f.admin_id = user.id;
      for (const b of state.bookings) if (b.user_id === oldId) b.user_id = user.id;
    }
    Object.assign(existing, user);
  } else {
    state.users.push({
      ...user,
      password: "",
      verification_token: null,
      verification_expires_at: null,
    });
  }
  state.session_user_id = user.id;
  saveState(state);
}

/** Signs the mock side out when the real session ends. */
export function clearMockSession(): void {
  const state = loadState();
  if (state.session_user_id === null) return;
  state.session_user_id = null;
  saveState(state);
}
