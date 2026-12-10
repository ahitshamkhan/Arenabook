"use client";

// Client component: resets its children's state with an effect cleanup.

import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

/**
 * Starts its children from scratch on every visit to the page.
 *
 * With cacheComponents, Next.js hides the page you leave instead of unmounting
 * it, so form values, spinners and success screens are still there when you
 * come back. That suits lists and filters, but not one-shot screens: a login
 * form must not keep the last person's password. Hiding a page runs its effect
 * cleanups, which is where the key changes.
 * See node_modules/next/dist/docs/app/guides/preserving-ui-state.md.
 */
export function FreshOnReturn({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
