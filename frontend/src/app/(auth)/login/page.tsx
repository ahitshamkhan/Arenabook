import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { FreshOnReturn } from "@/components/layout/fresh-on-return";

export const metadata: Metadata = { title: "Sign in" };

// Converted from frontend/design/login. The form itself is a client component.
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

      <FreshOnReturn>
        <LoginForm />
      </FreshOnReturn>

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
