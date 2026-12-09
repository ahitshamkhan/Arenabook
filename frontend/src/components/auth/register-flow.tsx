"use client";

// Client component: form state, submit handling, API errors, and swapping
// the form for the "check your email" screen after success.

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Mail, MailCheck, User } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import {
  Field,
  FieldError,
  FormNotice,
  SubmitButton,
  describedBy,
  errorId,
  fieldName,
} from "@/components/forms/form-parts";
import { IconInput } from "@/components/auth/icon-input";
import { PasswordInput } from "@/components/auth/password-input";
import {
  DemoVerifyLink,
  ResendVerificationButton,
} from "@/components/auth/verification-actions";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { fieldErrorsFrom, passwordRequirementsFrom } from "@/lib/api/validation";
import {
  normalizePkMobile,
  validateRegister,
  type FieldErrors,
} from "@/lib/validation/auth";

export function RegisterFlow() {
  const [registeredEmail, setRegisteredEmail] = useState("");
  return registeredEmail ? (
    <CheckEmail email={registeredEmail} />
  ) : (
    <RegisterForm onRegistered={setRegisteredEmail} />
  );
}

function RegisterForm({ onRegistered }: { onRegistered: (email: string) => void }) {
  const { register } = useAuth();
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [requirements, setRequirements] = useState<string[]>([]);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      full_name: String(data.get("full_name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? ""),
      password: String(data.get("password") ?? ""),
      terms,
    };
    setFormError("");
    setRequirements([]);
    const clientErrors = validateRegister(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      const user = await register({
        full_name: values.full_name,
        email: values.email,
        phone: normalizePkMobile(values.phone)!,
        password: values.password,
      });
      onRegistered(user.email);
    } catch (err) {
      setSubmitting(false);
      const fields = fieldErrorsFrom(err);
      const weak = passwordRequirementsFrom(err);
      if (Object.keys(fields).length) {
        setErrors(fields);
      } else if (weak.length) {
        setErrors({ password: (err as ApiError).message || "Choose a stronger password." });
        setRequirements(weak);
      } else if (err instanceof ApiError && err.code === "EMAIL_TAKEN") {
        setErrors({ email: err.message || "An account with this email already exists." });
      } else {
        setFormError(getErrorMessage(err));
      }
    }
  }

  function clearError(name: string) {
    if (name === "password") setRequirements([]);
    if (!errors[name]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  return (
    <>
      <div className="mb-8">
        <p className="mb-1 text-xs font-bold tracking-widest text-primary uppercase">
          Player registration
        </p>
        <h1 className="font-display text-5xl leading-none tracking-wide uppercase">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Book indoor courts across Islamabad.
        </p>
      </div>

      <form
        noValidate
        onSubmit={onSubmit}
        onChange={(e) => clearError(fieldName(e.target))}
        className="space-y-4"
      >
        <Field id="full-name" label="Full name" error={errors.full_name}>
          <IconInput
            icon={User}
            id="full-name"
            name="full_name"
            autoComplete="name"
            placeholder="e.g. Daniyal Khan"
            required
            {...describedBy("full-name", errors.full_name)}
          />
        </Field>

        <Field id="email" label="Email address" error={errors.email}>
          <IconInput
            icon={Mail}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@example.com"
            required
            {...describedBy("email", errors.email)}
          />
        </Field>

        <Field
          id="phone"
          label="Phone number"
          error={errors.phone}
          hintId="phone-hint"
          hint="Pakistani mobile number, without the leading 0."
        >
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-5 flex -translate-y-1/2 items-center gap-2 text-base font-semibold sm:text-sm">
              +92
              <span aria-hidden className="h-4 w-px bg-border" />
            </span>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="300 1234567"
              className="pl-16"
              required
              {...describedBy("phone", errors.phone, "phone-hint")}
            />
          </div>
        </Field>

        <Field
          id="password"
          label="Password"
          error={errors.password}
          footer={
            requirements.length ? (
              <ul
                id="password-requirements"
                aria-label="Password requirements not met"
                className="list-disc space-y-0.5 pr-1 pl-9 text-xs text-destructive"
              >
                {requirements.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : null
          }
        >
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            required
            {...describedBy("password", errors.password, requirements.length ? "password-requirements" : undefined)}
          />
        </Field>

        <div className="space-y-1.5">
          <Label className="items-start gap-3 px-1 pt-1 text-sm leading-snug font-normal text-muted-foreground">
            <Checkbox
              name="terms"
              checked={terms}
              onCheckedChange={(checked) => {
                setTerms(checked);
                clearError("terms");
              }}
              required
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? errorId("terms") : undefined}
              className="mt-0.5"
            />
            I agree to ArenaBook&apos;s Terms of Service and Privacy Policy.
          </Label>
          <FieldError id={errorId("terms")} message={errors.terms} />
        </div>

        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
          </FormNotice>
        ) : null}

        <SubmitButton submitting={submitting} submittingLabel="Creating account…">
          Create account
          <ArrowRight
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </SubmitButton>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary transition-colors hover:text-brand-teal"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}

/** Shown after a successful registration (account is created but unverified). */
function CheckEmail({ email }: { email: string }) {
  return (
    <div>
      <span className="mb-6 flex size-14 items-center justify-center rounded-full bg-brand-mint text-primary">
        <MailCheck className="size-6" aria-hidden />
      </span>
      <p className="mb-1 text-xs font-bold tracking-widest text-primary uppercase">
        Almost there
      </p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Check your email to verify your account
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        We sent a verification link to{" "}
        <span className="font-semibold text-foreground">{email}</span>. Open it to
        activate your account, then sign in.
      </p>

      <div className="mt-8 space-y-4 rounded-xl border bg-muted/40 p-5">
        <p className="text-sm text-muted-foreground">
          Didn&apos;t get it? Check your spam folder, or send a new link. Older links stop working.
        </p>
        <ResendVerificationButton email={email} />
        <DemoVerifyLink email={email} />
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Verified already?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary transition-colors hover:text-brand-teal"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
