"use client";

import { useEffect, useState } from "react";

/** Milliseconds -> "24:13" ("1:04:05" past an hour). Rounds up, so it only reads 00:00 at the end. Pure. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(total / 3600);
  const rest = `${two(Math.floor((total % 3600) / 60))}:${two(total % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}

/**
 * Ticks once a second until `target` (ISO 8601 UTC). The remaining time is
 * worked out from the clock on every tick, so a sleeping tab catches up.
 */
export function useCountdown(target: string) {
  const [now, setNow] = useState(() => Date.now());
  const remaining = new Date(target).getTime() - now;
  const expired = remaining <= 0;

  useEffect(() => {
    if (expired) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expired]);

  return { label: formatCountdown(remaining), expired };
}
