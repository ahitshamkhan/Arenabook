"use client";

// Client component: what the header shows depends on the signed-in user from
// AuthProvider, and logging out is a click handler that then navigates.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, LayoutGrid, Loader2, LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { User } from "@/lib/api/models";
import { cn } from "@/lib/utils";

export function firstName(user: Pick<User, "full_name">): string {
  return user.full_name.trim().split(/\s+/)[0] || user.full_name;
}

export function initials(user: Pick<User, "full_name">): string {
  const parts = user.full_name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** POST /auth/logout, then go to /. On failure the user stays signed in and can retry. */
export function useLogout(onDone?: () => void, onError?: () => void) {
  const { logout } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run() {
    setPending(true);
    setFailed(false);
    try {
      await logout();
      onDone?.();
      router.replace("/");
    } catch {
      setFailed(true);
      onError?.();
    } finally {
      setPending(false);
    }
  }

  return { logout: run, pending, failed };
}

type LogoutButtonProps = {
  variant?: "dark" | "outline" | "ghost";
  className?: string;
  /** Icon-only button (label kept for screen readers). */
  iconOnly?: boolean;
  onDone?: () => void;
};

export function LogoutButton({ variant = "dark", className, iconOnly, onDone }: LogoutButtonProps) {
  const { logout, pending, failed } = useLogout(onDone);
  const label = failed ? "Retry log out" : "Log out";
  const Icon = pending ? Loader2 : LogOut;
  return (
    <Button
      type="button"
      variant={variant}
      size={iconOnly ? "icon" : "default"}
      onClick={logout}
      disabled={pending}
      aria-label={iconOnly ? label : undefined}
      title={failed ? "Couldn't log out. Check your connection and try again." : undefined}
      className={className}
    >
      <Icon className={cn(pending && "animate-spin")} aria-hidden />
      {iconOnly ? null : label}
    </Button>
  );
}

/** Desktop header (sm and up): Login / Sign Up, or the account menu. */
export function HeaderAccount() {
  const { status, user } = useAuth();

  if (status === "loading") {
    return (
      <span
        aria-hidden
        className="hidden h-10 w-40 animate-pulse rounded-full bg-muted sm:block"
      />
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className={buttonVariants({
          variant: "dark",
          className: "hidden text-xs tracking-wider uppercase sm:inline-flex",
        })}
      >
        Login / Sign Up
      </Link>
    );
  }

  return <AccountMenu user={user} />;
}

function AccountMenu({ user }: { user: User }) {
  const { logout, pending } = useLogout(undefined, () =>
    toast.error("Couldn't log out", { description: "Check your connection and try again." }),
  );
  const item = "min-h-11 gap-2.5 rounded-lg px-3 text-sm font-semibold";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account menu for ${user.full_name}`}
        className="hidden h-11 max-w-56 items-center gap-2 rounded-full pr-3 pl-1.5 text-sm font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring sm:flex"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {initials(user)}
        </span>
        <span className="truncate">{firstName(user)}</span>
        {pending ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-56 rounded-2xl p-1.5">
        {user.role === "ADMIN" ? (
          <DropdownMenuItem className={item} render={<Link href="/admin" />}>
            <LayoutGrid aria-hidden />
            Admin area
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem className={item} render={<Link href="/profile" />}>
          <UserRound aria-hidden />
          Profile
        </DropdownMenuItem>
        <DropdownMenuItem className={item} onClick={() => void logout()} disabled={pending}>
          <LogOut aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Bottom of the mobile menu sheet. */
export function MobileAccount({ onNavigate }: { onNavigate: () => void }) {
  const { status, user } = useAuth();

  if (status === "loading") {
    return <span aria-hidden className="block h-10 w-full animate-pulse rounded-full bg-muted" />;
  }

  if (!user) {
    return (
      <Link
        href="/login"
        onClick={onNavigate}
        className={buttonVariants({ variant: "dark", className: "w-full" })}
      >
        Login / Sign Up
      </Link>
    );
  }

  return (
    <div className="space-y-3">
      <Link
        href="/profile"
        aria-label={`Profile: ${user.full_name}`}
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
          {initials(user)}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{user.full_name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
        </span>
      </Link>
      <LogoutButton className="w-full" onDone={onNavigate} />
    </div>
  );
}

/** Admin top bar: name and avatar (linking to the profile) and Log out. */
export function AdminTopbarAccount() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/profile"
        aria-label={`Profile: ${user.full_name}`}
        className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="hidden text-right sm:block">
          <span className="block max-w-48 truncate text-sm font-semibold">{user.full_name}</span>
          <span className="block max-w-48 truncate text-xs text-muted-foreground">{user.email}</span>
        </span>
        <span
          aria-hidden
          className="flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
        >
          {initials(user)}
        </span>
      </Link>
      <LogoutButton variant="outline" className="text-xs tracking-wider uppercase" />
    </div>
  );
}

/** Dark sidebar user card (desktop aside and mobile sheet). */
export function AdminSidebarAccount({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const { logout, pending, failed } = useLogout(onNavigate);
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent p-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
          {initials(user)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{user.full_name}</p>
          <p className="truncate text-xs text-sidebar-muted-foreground">{user.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        aria-label={failed ? "Retry log out" : "Log out"}
        title={failed ? "Couldn't log out. Try again." : "Log out"}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-sidebar-muted-foreground transition-colors outline-none hover:bg-sidebar hover:text-white focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <LogOut className="size-4" aria-hidden />
        )}
      </button>
    </div>
  );
}
