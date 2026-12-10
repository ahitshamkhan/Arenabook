import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

type LoadingStateProps = {
  /** spinner: centred spinner + label. skeleton: pulsing placeholder lines. */
  variant?: "spinner" | "skeleton";
  /** Read by screen readers; shown under the spinner. */
  label?: string;
  /** Number of skeleton lines. */
  lines?: number;
  className?: string;
};

export function LoadingState({
  variant = "spinner",
  label = "Loading…",
  lines = 3,
  className,
}: LoadingStateProps) {
  if (variant === "skeleton") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn("rounded-xl border bg-card p-6", className)}
      >
        <span className="sr-only">{label}</span>
        <div className="h-5 w-1/3 animate-pulse rounded-full bg-muted" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: lines }, (_, i) => (
            <div
              key={i}
              className="h-3.5 animate-pulse rounded-full bg-muted"
              style={{ width: `${90 - i * 15}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border bg-card px-6 py-16 text-center",
        className,
      )}
    >
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
      <p className="mt-4 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
