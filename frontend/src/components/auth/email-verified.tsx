import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

/** Success screen after verifying by link or by code. Verifying doesn't sign in. */
export function EmailVerified({ email }: { email: string }) {
  return (
    <div role="status" className="text-center">
      <span className="mx-auto mb-6 flex size-14 items-center justify-center rounded-full bg-brand-mint text-primary">
        <CheckCircle2 className="size-6" aria-hidden />
      </span>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Email verified</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        <span className="font-semibold break-words text-foreground">{email}</span> is confirmed. You can sign in
        now.
      </p>
      <Link href="/login" className={buttonVariants({ size: "lg", className: "mt-8 w-full" })}>
        Sign in to ArenaBook
      </Link>
    </div>
  );
}
