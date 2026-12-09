"use client";

// Client component: handles submit, field state and errors, signs in through
// AuthProvider and navigates with the router.

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, AtSign } from "lucide-react";

import { homePathFor, useAuth } from "@/components/auth/auth-provider";
import { DemoAccountsHint } from "@/components/auth/demo-accounts-hint";
import {
  Field,
  FormNotice,
  SubmitButton,
  describedBy,
  fieldName,
} from "@/components/forms/form-parts";
import { IconInput } from "@/components/auth/icon-input";
import { PasswordInput } from "@/components/auth/password-input";
import {
  DemoVerifyLink,
  ResendVerificationButton,
} from "@/components/auth/verification-actions";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import type { User } from "@/lib/api/models";
import { fieldErrorsFrom, safeNextPath } from "@/lib/api/validation";
import { validateLogin, type FieldErrors } from "@/lib/validation/auth";

/** ?next= wins (same-site paths only); otherwise ADMIN -> /admin, USER -> /dashboard. */
function destinationFor(user: User): string {
  const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
  return next ?? homePathFor(user);
}

export function LoginForm() {
  const router = useRouter();
  const { login, status, user } = useAuth();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (e.g. opened /login from a bookmark): go straight on.
  useEffect(() => {
    if (status === "authenticated" && user) router.replace(destinationFor(user));
  }, [status, user, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = {
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
    };
    setFormError("");
    setUnverifiedEmail("");
    const clientErrors = validateLogin(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      const signedIn = await login(values);
      // Keep the spinner until the next page renders.
      router.replace(destinationFor(signedIn));
    } catch (err) {
      setSubmitting(false);
      const fields = fieldErrorsFrom(err);
      if (Object.keys(fields).length) {
        setErrors(fields);
      } else if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(values.email);
        setFormError(err.message || "Please verify your email before signing in.");
      } else {
        setFormError(getErrorMessage(err));
      }
    }
  }

  function clearError(name: string) {
    if (!errors[name]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }

  return (
    <>
      <form
        noValidate
        onSubmit={onSubmit}
        onChange={(e) => clearError(fieldName(e.target))}
        className="space-y-5"
      >
        <Field id="email" label="Email address" error={errors.email}>
          <IconInput
            icon={AtSign}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@example.com"
            required
            {...describedBy("email", errors.email)}
          />
        </Field>

        <Field id="password" label="Password" error={errors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
            {...describedBy("password", errors.password)}
          />
        </Field>

        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
            {unverifiedEmail ? (
              <>
                <ResendVerificationButton email={unverifiedEmail} />
                <DemoVerifyLink email={unverifiedEmail} />
              </>
            ) : null}
          </FormNotice>
        ) : null}

        <SubmitButton submitting={submitting} submittingLabel="Signing in…">
          Sign in to ArenaBook
          <ArrowRight
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </SubmitButton>
      </form>
      <DemoAccountsHint />
    </>
  );
}
