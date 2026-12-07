import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, AtSign } from "lucide-react";

import { IconInput } from "@/components/auth/icon-input";
import { PasswordInput } from "@/components/auth/password-input";
import { UiOnlyForm } from "@/components/auth/ui-only-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export const metadata: Metadata = { title: "Sign in" };

const labelClass =
  "text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase";

// Converted from frontend/design/login. UI only: auth logic is feature 1.
export default function LoginPage() {
  return (
    <>
      <div className="mb-8">
        <p className="mb-1 text-xs font-bold tracking-widest text-primary uppercase">
          Welcome back
        </p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Sign in to your account
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Reserve your next court in seconds.
        </p>
      </div>

      <UiOnlyForm className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email" className={labelClass}>
            Email address
          </Label>
          <IconInput
            icon={AtSign}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="player@example.com"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className={labelClass}>
            Password
          </Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
        </div>

        <Button type="submit" size="lg" className="group mt-2 w-full">
          Sign in to ArenaBook
          <ArrowRight
            className="transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Button>
      </UiOnlyForm>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary transition-colors hover:text-brand-teal"
        >
          Sign up for free
        </Link>
      </p>
    </>
  );
}
