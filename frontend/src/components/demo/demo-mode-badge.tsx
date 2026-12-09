"use client";

// Client component: resetting demo data clears localStorage, signs out
// through AuthProvider and navigates, all triggered by a click.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical, Loader2, RotateCcw } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { USE_MOCKS } from "@/lib/api/config";
import { resetDemoData } from "@/lib/api/services/demo";

const CONFIRM =
  "Reset all demo data? Accounts, facilities and bookings go back to the seed, and you'll be signed out.";

/** Mock mode only: a small corner badge with "Reset demo data". */
export function DemoModeBadge() {
  const { logout } = useAuth();
  const router = useRouter();
  const [resetting, setResetting] = useState(false);
  if (!USE_MOCKS) return null;

  async function reset() {
    if (!window.confirm(CONFIRM)) return;
    setResetting(true);
    await resetDemoData();
    // Clears the signed-in user in AuthProvider without bouncing protected pages to /login.
    await logout();
    router.replace("/");
    setResetting(false);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex items-center gap-1 rounded-full border bg-card/95 py-1 pr-1 pl-3 text-xs shadow-lg backdrop-blur">
      <FlaskConical className="size-3.5 text-primary" aria-hidden />
      <span className="font-bold tracking-[0.08em] uppercase">Demo data</span>
      <button
        type="button"
        onClick={reset}
        disabled={resetting}
        className="ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-primary transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
      >
        {resetting ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <RotateCcw className="size-3.5" aria-hidden />
        )}
        Reset
      </button>
    </div>
  );
}
