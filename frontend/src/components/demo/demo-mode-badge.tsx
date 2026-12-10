"use client";

// Client component: a small menu whose items change the mock database in
// localStorage, and (for reset) sign out and navigate.

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarCheck, ChevronUp, FlaskConical, Hourglass, RotateCcw, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth/auth-provider";
import { USE_MOCKS } from "@/lib/api/config";
import { expirePendingHolds, finishConfirmedSessions, resetDemoData, simulatePriceChange } from "@/lib/api/services/demo";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const CONFIRM =
  "Reset all demo data? Accounts, facilities and bookings go back to the seed, and you'll be signed out.";

/** Mock mode only: corner badge with demo actions. */
export function DemoModeBadge() {
  const { logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!USE_MOCKS) return null;

  async function reset() {
    if (!window.confirm(CONFIRM)) return;
    await resetDemoData();
    // Clears the signed-in user in AuthProvider without bouncing protected pages to /login.
    await logout();
    router.replace("/");
  }

  async function raisePrice() {
    // On the slot picker and review pages ?court= says which court is on screen.
    const court = await simulatePriceChange(new URLSearchParams(window.location.search).get("court"));
    if (!court) {
      toast.error("No priced court to change");
      return;
    }
    toast.info(`${court.name} now costs more`, {
      description: `${formatMoney(court.normal_rate)}/hr, weekend ${formatMoney(court.weekend_rate)}/hr. Request the booking to see the price change.`,
    });
  }

  async function expireHolds() {
    const count = await expirePendingHolds();
    toast.info(
      count ? `${count} pending ${count === 1 ? "hold" : "holds"} ended` : "No pending holds to expire",
      { description: count ? "Reload the page to see the expired status." : undefined },
    );
  }

  async function finishSessions() {
    const count = await finishConfirmedSessions();
    toast.info(
      count ? `${count} confirmed ${count === 1 ? "session" : "sessions"} moved into the past` : "No confirmed sessions to finish",
      { description: count ? "Reload the page to mark them completed." : undefined },
    );
  }

  const run = (action: () => Promise<void>) => async () => {
    setBusy(true);
    try {
      await action();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const items = [
    { icon: TrendingUp, label: "Simulate price change", action: raisePrice },
    { icon: Hourglass, label: "Expire pending holds", action: expireHolds },
    { icon: CalendarCheck, label: "Finish confirmed sessions", action: finishSessions },
    { icon: RotateCcw, label: "Reset demo data", action: reset },
  ];

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2 text-xs"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      {open ? (
        <ul id="demo-menu" className="w-60 rounded-2xl border bg-card p-1.5 shadow-lg">
          {items.map(({ icon: Icon, label, action }) => (
            <li key={label}>
              <button
                type="button"
                onClick={run(action)}
                disabled={busy}
                className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
              >
                <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                {label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="demo-menu"
        className="flex h-9 items-center gap-1.5 rounded-full border bg-card/95 px-3 font-bold tracking-[0.08em] uppercase shadow-lg backdrop-blur transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <FlaskConical className="size-3.5 text-primary" aria-hidden />
        Demo data
        <ChevronUp className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
    </div>
  );
}
