"use client";

// Client component: ticks every second and asks for fresh data at zero.

import { useEffect } from "react";
import { Timer } from "lucide-react";

import { useCountdown } from "@/lib/hooks/use-countdown";
import { cn } from "@/lib/utils";

const RECHECK_MS = 10_000;

/**
 * "Held for 24:13". Render only while the booking is PENDING. At zero it calls
 * onExpire, and again every 10 s until the status changes, in case this
 * device's clock runs ahead of the server's. onExpire must be stable.
 */
export function HoldCountdown({
  expiresAt,
  onExpire,
  className,
}: {
  expiresAt: string;
  onExpire: () => void;
  className?: string;
}) {
  const { label, expired } = useCountdown(expiresAt);

  useEffect(() => {
    if (!expired) return;
    onExpire();
    const timer = setInterval(onExpire, RECHECK_MS);
    return () => clearInterval(timer);
  }, [expired, onExpire]);

  return (
    <span role="timer" className={cn("inline-flex items-center gap-1.5 font-semibold", className)}>
      <Timer className="size-4 shrink-0" aria-hidden />
      {expired ? (
        "Hold ended, checking…"
      ) : (
        <span>
          Held for <span className="tabular-nums">{label}</span>
        </span>
      )}
    </span>
  );
}
