"use client";

// Client component: the session is only known in the browser (AuthProvider),
// and redirecting needs usePathname/useRouter. Protected children render
// only after the check passes, so there is no flash of protected content.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ShieldX } from "lucide-react";

import { homePathFor, useAuth } from "@/components/auth/auth-provider";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import type { Role } from "@/lib/api/models";

type RequireAuthProps = {
  /** Required role; omit to allow any signed-in user. */
  role?: Role;
  /** "screen" centres states on an empty page (admin, which has no shell until allowed). */
  frame?: "page" | "screen";
  children: React.ReactNode;
};

export function RequireAuth({ role, frame = "page", children }: RequireAuthProps) {
  const { status, user, error, refresh, signedOutByUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const mustSignIn = status === "unauthenticated" && !signedOutByUser;

  useEffect(() => {
    if (!mustSignIn) return;
    const next = pathname + window.location.search;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [mustSignIn, pathname, router]);

  const Frame = frame === "screen" ? ScreenFrame : PageFrame;

  if (status === "error") {
    return (
      <Frame>
        <ErrorState
          title="We couldn't check your session"
          message={getErrorMessage(error)}
          onRetry={() => void refresh()}
        />
      </Frame>
    );
  }

  if (status !== "authenticated" || !user) {
    return (
      <Frame>
        <LoadingState label={mustSignIn ? "Redirecting to sign in…" : "Checking your account…"} />
      </Frame>
    );
  }

  if (role && user.role !== role) {
    return (
      <Frame>
        <EmptyState
          icon={ShieldX}
          title="You don't have access"
          description={
            <>
              {role === "ADMIN"
                ? "This area is for facility administrators."
                : "Admin accounts can't book courts, so this page is for players."}{" "}
              You&apos;re signed in as{" "}
              <span className="font-semibold text-foreground">{user.email}</span>.
            </>
          }
          action={
            <Link href={homePathFor(user)} className={buttonVariants()}>
              {user.role === "ADMIN" ? "Go to the admin area" : "Go to my dashboard"}
            </Link>
          }
        />
      </Frame>
    );
  }

  return children;
}

function PageFrame({ children }: { children: React.ReactNode }) {
  return <div className="py-6">{children}</div>;
}

function ScreenFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 items-center justify-center p-4">
      <div className="w-full max-w-lg">{children}</div>
    </div>
  );
}
