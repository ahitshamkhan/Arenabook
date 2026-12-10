"use client";

// Client component: reads ?token= with useSearchParams and calls
// POST /auth/verify-email from the browser, with loading/success/error state.

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AtSign, CheckCircle2, MailCheck, MailX } from "lucide-react";

import { Field, SubmitButton, describedBy } from "@/components/forms/form-parts";
import { IconInput } from "@/components/auth/icon-input";
import {
  ResendStatusText,
  useResendVerification,
} from "@/components/auth/verification-actions";
import { ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { verifyEmail } from "@/lib/api/services/auth";

type State =
  | { status: "loading" }
  | { status: "success"; email: string }
  | { status: "invalid" }
  | { status: "error"; message: string };

export function VerifyEmail() {
  const token = useSearchParams().get("token") ?? "";
  // Keyed: a different link starts over instead of showing the last result.
  return <Verify key={token} token={token} />;
}

function Verify({ token }: { token: string }) {
  const [state, setState] = useState<State>(
    token ? { status: "loading" } : { status: "invalid" },
  );
  const [attempt, setAttempt] = useState(0);
  // A token works once. Strict Mode runs effects twice in development, so
  // remember which (token, attempt) was already sent instead of sending again.
  const sent = useRef("");

  useEffect(() => {
    const key = `${token}#${attempt}`;
    if (!token || sent.current === key) return;
    sent.current = key;
    verifyEmail({ token })
      .then((user) => setState({ status: "success", email: user.email }))
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.code === "INVALID_TOKEN") setState({ status: "invalid" });
        else setState({ status: "error", message: getErrorMessage(err) });
      });
  }, [token, attempt]);

  if (state.status === "loading") {
    return <LoadingState label="Verifying your email…" />;
  }

  if (state.status === "error") {
    return (
      <ErrorState
        title="We couldn't verify your email"
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setAttempt((n) => n + 1);
        }}
      />
    );
  }

  if (state.status === "success") {
    return (
      <div className="text-center">
        <span className="mx-auto mb-6 flex size-14 items-center justify-center rounded-full bg-brand-mint text-primary">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Email verified</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{state.email}</span> is confirmed.
          You can sign in now.
        </p>
        <Link
          href="/login"
          className={buttonVariants({ size: "lg", className: "mt-8 w-full" })}
        >
          Sign in to ArenaBook
        </Link>
      </div>
    );
  }

  return <InvalidToken hasToken={!!token} />;
}

function InvalidToken({ hasToken }: { hasToken: boolean }) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const { status, error, resend } = useResendVerification();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFieldError("Enter a valid email address.");
      return;
    }
    resend(value);
  }

  return (
    <div>
      <span className="mb-6 flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <MailX className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        This link doesn&apos;t work
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {hasToken
          ? "This verification link is invalid, has expired or was already used. Links work for 24 hours, and stop when a newer one is sent."
          : "This page needs the link from your verification email."}{" "}
        Enter your email and we&apos;ll send a fresh link.
      </p>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field id="resend-email" label="Email address" error={fieldError}>
          <IconInput
            icon={AtSign}
            id="resend-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldError("");
            }}
            {...describedBy("resend-email", fieldError)}
          />
        </Field>
        <SubmitButton submitting={status === "sending"} submittingLabel="Sending…">
          <MailCheck aria-hidden />
          {status === "sent" ? "Send another link" : "Send a new verification link"}
        </SubmitButton>
        <ResendStatusText status={status} error={error} />
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link
          href="/login"
          className="font-semibold text-primary transition-colors hover:text-brand-teal"
        >
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
