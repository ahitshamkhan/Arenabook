import { AlertTriangle, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ErrorStateProps = {
  title?: string;
  /** User-facing message, usually from getErrorMessage(err). */
  message: string;
  /**
   * Shows a Retry button. A function prop, so only client components can
   * pass it; server components can render ErrorState without it.
   */
  onRetry?: () => void;
  retryLabel?: string;
  /** Disables the Retry button while a retry is in flight. */
  retrying?: boolean;
  className?: string;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retryLabel = "Retry",
  retrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center rounded-xl border border-destructive/20 bg-card px-6 py-16 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <h2 className="mt-4 text-lg font-bold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button className="mt-6" onClick={onRetry} disabled={retrying}>
          <RotateCw className={cn("size-4", retrying && "animate-spin")} aria-hidden />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
