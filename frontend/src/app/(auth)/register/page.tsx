import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, User } from "lucide-react";

import { IconInput } from "@/components/auth/icon-input";
import { PasswordInput } from "@/components/auth/password-input";
import { UiOnlyForm } from "@/components/auth/ui-only-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = { title: "Create account" };

const labelClass =
  "text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase";

// Converted from frontend/design/sign-up. UI only: auth logic is feature 1.
export default function RegisterPage() {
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

      <UiOnlyForm className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="full-name" className={labelClass}>
            Full name
          </Label>
          <IconInput
            icon={User}
            id="full-name"
            name="fullName"
            autoComplete="name"
            placeholder="e.g. Daniyal Khan"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email" className={labelClass}>
            Email address
          </Label>
          <IconInput
            icon={Mail}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@example.com"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone" className={labelClass}>
            Phone number
          </Label>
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
              aria-describedby="phone-hint"
              className="pl-16"
              required
            />
          </div>
          <p id="phone-hint" className="px-1 text-xs text-muted-foreground">
            Pakistani mobile number, without the leading 0.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className={labelClass}>
            Password
          </Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            required
          />
        </div>

        <Label className="items-start gap-3 px-1 pt-1 text-sm leading-snug font-normal text-muted-foreground">
          <Checkbox name="terms" required className="mt-0.5" />
          I agree to ArenaBook&apos;s Terms of Service and Privacy Policy.
        </Label>

        <Button type="submit" size="lg" className="group mt-2 w-full">
          Create account
          <ArrowRight
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Button>
      </UiOnlyForm>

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
