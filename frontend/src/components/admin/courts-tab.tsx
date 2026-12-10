"use client";

// Client component: active toggles that PATCH immediately, and the add/edit
// court dialog state.

import { useState } from "react";
import { LayoutGrid, Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";

import { CourtDialog } from "@/components/admin/court-dialog";
import { SectionTitle, type TabProps } from "@/components/admin/facility-workspace";
import { Pill } from "@/components/admin/status-badge";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court, SportCode } from "@/lib/api/models";
import { updateCourt } from "@/lib/api/services/admin-facilities";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

const SPORT_TILE: Record<SportCode, { short: string; className: string }> = {
  CRICKET: { short: "CR", className: "bg-surface-dark text-accent" },
  BADMINTON: { short: "BD", className: "bg-brand-teal text-white" },
  TABLE_TENNIS: { short: "TT", className: "bg-accent text-accent-foreground" },
  PADEL: { short: "PD", className: "bg-brand-mint text-primary" },
};

export function CourtsTab({ facility, onChange, refresh, goTo }: TabProps) {
  const [dialog, setDialog] = useState<{ open: boolean; court?: Court }>({ open: false });
  const [toggling, setToggling] = useState<string | null>(null);

  function saved(court: Court, created: boolean) {
    // Optimistic local update, then a quiet refresh for derived fields (sports).
    const courts = created
      ? [...facility.courts, court]
      : facility.courts.map((c) => (c.id === court.id ? court : c));
    onChange({ ...facility, courts });
    refresh();
    toast.success(created ? `${court.name} added` : `${court.name} saved`, {
      description: created ? "Set its prices on the Pricing tab." : undefined,
      action: created ? { label: "Pricing", onClick: () => goTo("pricing") } : undefined,
    });
  }

  async function toggle(court: Court, active: boolean) {
    setToggling(court.id);
    try {
      const updated = await updateCourt(court.id, { is_active: active });
      onChange({ ...facility, courts: facility.courts.map((c) => (c.id === updated.id ? updated : c)) });
      refresh();
      toast.success(active ? `${court.name} is active` : `${court.name} is inactive`);
    } catch (err) {
      toast.error(`Couldn't update ${court.name}`, { description: getErrorMessage(err) });
    } finally {
      setToggling(null);
    }
  }

  const addButton = (
    <Button onClick={() => setDialog({ open: true })}>
      <Plus aria-hidden />
      Add court
    </Button>
  );

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <SectionTitle
        title="Courts"
        description="Each court is booked on its own. Inactive courts stay in your setup but players can't see or book them."
        action={facility.courts.length ? addButton : null}
      />

      {facility.courts.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="No courts yet"
          description="Add the courts, nets or tables players can book at this venue."
          action={addButton}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {facility.courts.map((court) => {
            const tile = SPORT_TILE[court.sport_code];
            const busy = toggling === court.id;
            return (
              <li
                key={court.id}
                className={cn(
                  "flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center",
                  !court.is_active && "bg-muted/50",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <span
                    aria-hidden
                    className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl font-display text-xl tracking-wide", tile.className)}
                  >
                    {tile.short}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-2xl leading-none tracking-wide uppercase">{court.name}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      {SPORT_LABELS[court.sport_code]}
                      {court.normal_rate ? (
                        <span className="font-semibold text-foreground">{formatMoney(court.normal_rate)} / hr</span>
                      ) : (
                        <Pill tone="warn">Not priced</Pill>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <label className="flex items-center gap-2.5">
                    {busy ? (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />
                    ) : null}
                    <Switch
                      checked={court.is_active}
                      onCheckedChange={(checked) => toggle(court, checked)}
                      disabled={busy}
                      aria-label={`${court.name} active`}
                    />
                    <span className="w-16 text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase">
                      {court.is_active ? "Active" : "Inactive"}
                    </span>
                  </label>
                  <Button variant="outline" size="sm" onClick={() => setDialog({ open: true, court })}>
                    <Pencil aria-hidden />
                    Edit
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CourtDialog
        facilityId={facility.id}
        court={dialog.court}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onSaved={saved}
      />
    </section>
  );
}
