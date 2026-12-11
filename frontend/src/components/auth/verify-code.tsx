"use client";

// Client component: the code input, verify and resend requests, and swapping
// to the success screen.

import Link from "next/link";
import { useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { ArrowRight, MailCheck } from "lucide-react";

import { EmailVerified } from "@/components/auth/email-verified";
import { DemoVerifyLink, ResendVerificationButton } from "@/components/auth/verification-actions";
import { Field, FormNotice, SubmitButton, describedBy } from "@/components/forms/form-parts";
import { Input } from "@/components/ui/input";
import { usesMock } from "@/lib/api/config";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { verifyEmail } from "@/lib/api/services/auth";

const CODE_LENGTH = 6;

/** "123 456" or "Code: 123456" -> "123456". Pure. */
export function codeDigits(text: string): string {
  return text.replace(/\D/g, "").slice(0, CODE_LENGTH);
}

/** Shown after registering: verify with the emailed 6-digit code. */
export function VerifyCode({ email }: { email: string }) {
  const [code, setCode] = useState("");
  /** Under the input: something about this code. */
  const [codeError, setCodeError] = useState("");
  /** Above the button: anything else, such as no connection. */
  const [formError, setFormError] = useState("");
  /** After 5 wrong codes the API kills the code, so only a resend helps. */
  const [locked, setLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  // Changing the input's key remounts it, so autoFocus runs again after a resend.
  const [round, setRound] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  function change(text: string) {
    setCode(codeDigits(text));
    setCodeError("");
  }

  // maxLength would cut "123 456" to "123 45" before we could drop the space.
  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    if (!locked) change(event.clipboardData.getData("text"));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || locked) return;
    setFormError("");
    if (code.length !== CODE_LENGTH) {
      setCodeError("Enter all 6 digits.");
      input.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const user = await verifyEmail({ email, code });
      setVerifiedEmail(user.email);
    } catch (err) {
      setSubmitting(false);
      if (err instanceof ApiError && err.code === "TOO_MANY_ATTEMPTS") {
        setLocked(true);
        setCode("");
        setCodeError("");
        setFormError("Too many incorrect codes, so this code no longer works. Request a new one below.");
      } else if (err instanceof ApiError && err.code === "INVALID_CODE") {
        setCodeError("That code is incorrect or has expired. Check it, or request a new one.");
        input.current?.select(); // Typing replaces the wrong code.
      } else {
        setFormError(getErrorMessage(err));
      }
    }
  }

  function onResent() {
    setLocked(false);
    setCode("");
    setCodeError("");
    setFormError("");
    setRound((r) => r + 1);
  }

  if (verifiedEmail) return <EmailVerified email={verifiedEmail} />;

  return (
    <div>
      <span className="mb-6 flex size-14 items-center justify-center rounded-full bg-brand-mint text-primary">
        <MailCheck className="size-6" aria-hidden />
      </span>
      <p className="mb-1 text-xs font-bold tracking-widest text-primary uppercase">Almost there</p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Enter the 6-digit code sent to <span className="break-words text-primary">{email}</span>
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The code works for 10 minutes. You can also use the link we sent with it.
      </p>

      <form noValidate onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field id="code" label="Verification code" error={codeError}>
          <Input
            key={round}
            ref={input}
            id="code"
            name="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            placeholder="000000"
            value={code}
            onChange={(e) => change(e.target.value)}
            onPaste={onPaste}
            readOnly={submitting}
            disabled={locked}
            autoFocus
            required
            // The extra left padding balances the gap letter-spacing leaves after the last digit.
            className="h-14 pr-5 pl-[calc(1.25rem+0.4em)] text-center font-mono text-2xl font-semibold tracking-[0.4em] placeholder:font-normal placeholder:text-muted-foreground/40 sm:text-2xl"
            {...describedBy("code", codeError)}
          />
        </Field>
        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
          </FormNotice>
        ) : null}
        <SubmitButton submitting={submitting} disabled={locked} submittingLabel="Verifying…">
          Verify
          <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
        </SubmitButton>
      </form>

      <div className="mt-6 space-y-4 rounded-xl border bg-muted/40 p-5">
        <p className="text-sm text-muted-foreground">Didn&apos;t get it? Check your spam folder, or send a new code.</p>
        <ResendVerificationButton
          email={email}
          label="Resend code"
          sentLabel="Resend code"
          sentMessage="If this account still needs verifying, a new code is on its way. Older codes stop working."
          onSent={onResent}
        />
        <DemoVerifyLink email={email} />
        {usesMock("auth") ? (
          <p className="text-xs text-muted-foreground">
            Demo: the code is printed in the browser console (press F12).
          </p>
        ) : null}
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Verified already?{" "}
        <Link href="/login" className="font-semibold text-primary transition-colors hover:text-brand-teal">
          Sign in
        </Link>
      </p>
    </div>
  );
}
