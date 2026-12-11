"use client";

// Client component: both actions run on click and keep request state
// (sending / sent / error), which needs event handlers and useState.

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FlaskConical, Loader2, MailCheck, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usesMock } from "@/lib/api/config";
import { getErrorMessage } from "@/lib/api/errors";
import { resendVerification } from "@/lib/api/services/auth";
import { getDemoVerificationToken } from "@/lib/api/services/demo";
import { retryAfterSecondsFrom } from "@/lib/api/validation";
import { useCountdown } from "@/lib/hooks/use-countdown";
import { cn } from "@/lib/utils";

export const RESENT_MESSAGE = "If an account exists, we sent a new link.";

export type ResendStatus = "idle" | "sending" | "sent" | "error";

/**
 * POST /auth/resend-verification state. Success never reveals whether the
 * account exists. `retryAt` is set while the hourly limit blocks this email.
 */
export function useResendVerification() {
  const [status, setStatus] = useState<ResendStatus>("idle");
  const [error, setError] = useState("");
  const [retryAt, setRetryAt] = useState<string | null>(null);

  /** Resolves true when the request was accepted. */
  async function resend(email: string): Promise<boolean> {
    setStatus("sending");
    try {
      await resendVerification({ email });
      setStatus("sent");
      return true;
    } catch (err) {
      const seconds = retryAfterSecondsFrom(err);
      if (seconds) setRetryAt(new Date(Date.now() + seconds * 1000).toISOString());
      setError(getErrorMessage(err));
      setStatus("error");
      return false;
    }
  }

  const reset = useCallback(() => {
    setStatus("idle");
    setRetryAt(null);
  }, []);

  return { status, error, retryAt, resend, reset };
}

/** Status line under a resend control. */
export function ResendStatusText({
  status,
  error,
  sentMessage = RESENT_MESSAGE,
}: {
  status: ResendStatus;
  error: string;
  sentMessage?: string;
}) {
  return (
    <div aria-live="polite" className="text-xs">
      {status === "sent" ? <p className="text-muted-foreground">{sentMessage}</p> : null}
      {status === "error" ? <p className="font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

/** "Resend in 59:12". Mounted only while blocked, so it starts from the current time. */
function RetryCountdown({ until, onDone }: { until: string; onDone: () => void }) {
  const { label, expired } = useCountdown(until);
  useEffect(() => {
    if (expired) onDone();
  }, [expired, onDone]);
  return (
    // One element: the button lays its children out with a gap between them.
    <span className="tabular-nums">Resend in {label}</span>
  );
}

export function ResendVerificationButton({
  email,
  label = "Resend verification email",
  sentLabel = "Send another link",
  sentMessage,
  onSent,
  className,
}: {
  email: string;
  label?: string;
  /** Button text after a successful send. */
  sentLabel?: string;
  sentMessage?: string;
  onSent?: () => void;
  className?: string;
}) {
  const { status, error, retryAt, resend, reset } = useResendVerification();

  async function send() {
    if (await resend(email)) onSent?.();
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Button
        type="button"
        variant="outline"
        className="text-foreground"
        onClick={send}
        disabled={status === "sending" || retryAt !== null || !email}
      >
        {status === "sending" ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : status === "sent" ? (
          <RotateCw aria-hidden />
        ) : (
          <MailCheck aria-hidden />
        )}
        {retryAt ? (
          <RetryCountdown key={retryAt} until={retryAt} onDone={reset} />
        ) : status === "sent" ? (
          sentLabel
        ) : (
          label
        )}
      </Button>
      <ResendStatusText status={status} error={error} sentMessage={sentMessage} />
    </div>
  );
}

/**
 * Mock mode only: there is no inbox, so open /verify-email with the
 * account's current token. Reads the token on click, so it still works
 * after a resend replaced it.
 */
export function DemoVerifyLink({ email }: { email: string }) {
  const router = useRouter();
  const [missing, setMissing] = useState(false);
  if (!usesMock("auth")) return null;

  async function open() {
    const token = await getDemoVerificationToken(email);
    if (!token) {
      setMissing(true);
      return;
    }
    router.push(`/verify-email?token=${encodeURIComponent(token)}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <FlaskConical className="size-3.5 text-primary" aria-hidden />
      <button
        type="button"
        onClick={open}
        className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
      >
        Verify now (demo)
      </button>
      <span className="text-muted-foreground">
        {missing ? "This account has no pending verification." : "Mock mode skips the email."}
      </span>
    </div>
  );
}
