"use client";

// Client component: loads GET /publish-check, publishes / unpublishes on
// click, and confirms unpublishing in a dialog.

import { useState } from "react";
import { ArrowRight, CheckCircle2, CircleAlert, EyeOff, Globe, Loader2, Rocket } from "lucide-react";
import { toast } from "sonner";

import { SectionTitle, type TabProps } from "@/components/admin/facility-workspace";
import { FacilityStatusBadge } from "@/components/admin/status-badge";
import { ErrorState, LoadingState } from "@/components/states";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { PUBLISH_REQUIREMENTS } from "@/lib/api/labels";
import type { PublishCheck, PublishRequirement } from "@/lib/api/models";
import {
  getPublishCheck,
  publishFacility,
  unpublishFacility,
} from "@/lib/api/services/admin-facilities";
import { useResource } from "@/lib/hooks/use-resource";
import { cn } from "@/lib/utils";

/** missing keys from a 409 PUBLISH_REQUIREMENTS_MISSING, else null. Pure. */
export function missingFrom(err: unknown): PublishRequirement[] | null {
  if (!(err instanceof ApiError) || err.code !== "PUBLISH_REQUIREMENTS_MISSING") return null;
  const list = err.details.missing;
  return Array.isArray(list) ? (list.filter((k) => typeof k === "string") as PublishRequirement[]) : [];
}

export function PublishTab({ facility, onChange, goTo }: TabProps) {
  // Re-check whenever the facility changes (updated_at moves on every save).
  const { state, reload, setData } = useResource(
    () => getPublishCheck(facility.id),
    `${facility.id}:${facility.updated_at}:${facility.courts.map((c) => `${c.is_active}${c.normal_rate?.amount}${c.weekend_rate?.amount}`).join()}`,
  );
  const [busy, setBusy] = useState<"publish" | "unpublish" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const published = facility.status === "PUBLISHED";

  async function publish() {
    setBusy("publish");
    try {
      const updated = await publishFacility(facility.id);
      onChange(updated);
      toast.success(`${updated.name} is live`, { description: "Players can now find and book it." });
    } catch (err) {
      const missing = missingFrom(err);
      if (missing) {
        setData({ ready: false, missing });
        toast.error("Not ready to publish yet", { description: "Finish the items marked below." });
      } else {
        toast.error("Couldn't publish", { description: getErrorMessage(err) });
      }
    } finally {
      setBusy(null);
    }
  }

  async function unpublish() {
    setBusy("unpublish");
    try {
      const updated = await unpublishFacility(facility.id);
      onChange(updated);
      setConfirmOpen(false);
      toast.success(`${updated.name} is unpublished`, { description: "It's hidden from players." });
    } catch (err) {
      toast.error("Couldn't unpublish", { description: getErrorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <SectionTitle
          title="Publish checklist"
          description="Everything players need before the facility can go live."
        />
        {state.status === "loading" ? (
          <LoadingState variant="skeleton" lines={5} label="Checking setup…" />
        ) : state.status === "error" ? (
          <ErrorState title="Couldn't check this facility" message={getErrorMessage(state.error)} onRetry={reload} />
        ) : (
          <Checklist check={state.data} goTo={goTo} />
        )}
      </section>

      <aside className="flex flex-col gap-5 rounded-2xl bg-surface-dark p-6 text-sidebar-foreground shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold tracking-[0.08em] text-sidebar-muted-foreground uppercase">Status</p>
          <FacilityStatusBadge status={facility.status} />
        </div>
        <div>
          <p className="font-display text-4xl leading-none tracking-wide text-white uppercase">
            {published ? "Live for players" : facility.status === "UNPUBLISHED" ? "Hidden from players" : "Not live yet"}
          </p>
          <p className="mt-3 text-sm text-sidebar-muted-foreground">
            {published
              ? "The facility appears in search and players can request bookings. Unpublishing hides it; existing bookings are not cancelled."
              : "Once published, players can find this facility, see its courts and prices, and request bookings."}
          </p>
        </div>

        {published ? (
          <Button
            variant="outline"
            size="lg"
            className="mt-auto border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
            onClick={() => setConfirmOpen(true)}
            disabled={busy !== null}
          >
            <EyeOff aria-hidden />
            Unpublish
          </Button>
        ) : (
          <Button
            size="lg"
            className="mt-auto bg-accent text-accent-foreground hover:bg-accent/90"
            onClick={publish}
            disabled={busy !== null || state.status !== "success" || !state.data.ready}
          >
            {busy === "publish" ? <Loader2 className="animate-spin" aria-hidden /> : <Rocket aria-hidden />}
            {busy === "publish" ? "Publishing…" : "Publish facility"}
          </Button>
        )}
        {!published && state.status === "success" && !state.data.ready ? (
          <p className="text-xs text-sidebar-muted-foreground">
            Complete {state.data.missing.length} more {state.data.missing.length === 1 ? "item" : "items"} to publish.
          </p>
        ) : null}
      </aside>

      <AlertDialog open={confirmOpen} onOpenChange={(open) => busy === null && setConfirmOpen(open)}>
        <AlertDialogContent className="rounded-2xl p-6">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
              Unpublish {facility.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Players won&apos;t be able to find or book it until you publish again. Bookings already made are
              not cancelled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6">
            <AlertDialogCancel disabled={busy !== null}>Keep it live</AlertDialogCancel>
            <Button variant="destructive" onClick={unpublish} disabled={busy !== null}>
              {busy === "unpublish" ? <Loader2 className="animate-spin" aria-hidden /> : <Globe aria-hidden />}
              {busy === "unpublish" ? "Unpublishing…" : "Unpublish"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Checklist({ check, goTo }: { check: PublishCheck; goTo: TabProps["goTo"] }) {
  return (
    <ul className="flex flex-col gap-2">
      {PUBLISH_REQUIREMENTS.map((req) => {
        const missing = check.missing.includes(req.key);
        return (
          <li
            key={req.key}
            className={cn(
              "flex flex-col gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center",
              missing ? "border-[#f3c9a3] bg-[#fff8f2]" : "bg-card",
            )}
          >
            <div className="flex flex-1 items-start gap-3">
              {missing ? (
                <CircleAlert className="mt-0.5 size-5 shrink-0 text-[#d9822b]" aria-label="Missing" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-emerald" aria-label="Done" />
              )}
              <div>
                <p className="text-sm font-semibold">{req.label}</p>
                <p className="text-xs text-muted-foreground">{req.hint}</p>
              </div>
            </div>
            {missing ? (
              <Button variant="outline" size="sm" className="self-start sm:self-auto" onClick={() => goTo(req.tab)}>
                Fix in {req.tab.charAt(0).toUpperCase() + req.tab.slice(1)}
                <ArrowRight aria-hidden />
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
