"use client";

// Client component: both actions run on click and keep request state
// (sending / sent / error), which needs event handlers and useState.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical, Loader2, MailCheck, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usesMock } from "@/lib/api/config";
import { getErrorMessage } from "@/lib/api/errors";
import { resendVerification } from "@/lib/api/services/auth";
import { getDemoVerificationToken } from "@/lib/api/services/demo";
import { cn } from "@/lib/utils";

export const RESENT_MESSAGE = "If an account exists, we sent a new link.";

export type ResendStatus = "idle" | "sending" | "sent" | "error";

/** POST /auth/resend-verification state. Always 204, so success never reveals whether the account exists. */
export function useResendVerification() {
  const [status, setStatus] = useState<ResendStatus>("idle");
  const [error, setError] = useState("");

  async function resend(email: string) {
    setStatus("sending");
    try {
      await resendVerification({ email });
      setStatus("sent");
    } catch (err) {
      setError(getErrorMessage(err));
      setStatus("error");
    }
  }

  return { status, error, resend, reset: () => setStatus("idle") };
}

/** Status line under a resend control. */
export function ResendStatusText({ status, error }: { status: ResendStatus; error: string }) {
  return (
    <div aria-live="polite" className="text-xs">
      {status === "sent" ? <p className="text-muted-foreground">{RESENT_MESSAGE}</p> : null}
      {status === "error" ? <p className="font-medium text-destructive">{error}</p> : null}
    </div>
  );
}

export function ResendVerificationButton({
  email,
  className,
}: {
  email: string;
  className?: string;
}) {
  const { status, error, resend } = useResendVerification();

  return (
    <div className={cn("space-y-2", className)}>
      <Button
        type="button"
        variant="outline"
        className="text-foreground"
        onClick={() => resend(email)}
        disabled={status === "sending" || !email}
      >
        {status === "sending" ? (
          <Loader2 className="animate-spin" aria-hidden />
        ) : status === "sent" ? (
          <RotateCw aria-hidden />
        ) : (
          <MailCheck aria-hidden />
        )}
        {status === "sent" ? "Send another link" : "Resend verification email"}
      </Button>
      <ResendStatusText status={status} error={error} />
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
