"use client";

// Client component: the admin's facilities come from the session-scoped API
// (cookie), so they are loaded in the browser.

import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, Plus } from "lucide-react";

import { FacilityStatusBadge } from "@/components/admin/status-badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS, type FacilityTab } from "@/lib/api/labels";
import type { Facility } from "@/lib/api/models";
import { listMyFacilities } from "@/lib/api/services/admin-facilities";
import { useResource } from "@/lib/hooks/use-resource";

export function NewFacilityButton() {
  return (
    <Link href="/admin/facilities/new" className={buttonVariants({ size: "lg" })}>
      <Plus aria-hidden />
      New facility
    </Link>
  );
}

/** Admin's facilities as cards. `tab` opens a specific workspace tab (Schedule / Pricing shortcuts). */
export function FacilityList({ tab }: { tab?: FacilityTab }) {
  const { state, reload } = useResource(() => listMyFacilities().then((r) => r.items), "facilities");

  if (state.status === "loading") {
    return (
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <LoadingState key={i} variant="skeleton" label="Loading facilities…" />
        ))}
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <ErrorState
        title="Couldn't load your facilities"
        message={getErrorMessage(state.error)}
        onRetry={reload}
      />
    );
  }
  if (state.data.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="No facilities yet"
        description="Create your first venue, then add courts, opening hours and prices before publishing it."
        action={<NewFacilityButton />}
      />
    );
  }
  return (
    <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {state.data.map((f) => (
        <li key={f.id}>
          <FacilityCard facility={f} tab={tab} />
        </li>
      ))}
    </ul>
  );
}

function FacilityCard({ facility: f, tab }: { facility: Facility; tab?: FacilityTab }) {
  const active = f.courts.filter((c) => c.is_active).length;
  const href = `/admin/facilities/${f.id}${tab ? `?tab=${tab}` : ""}`;
  return (
    <Link
      href={href}
      className="group flex h-full flex-col gap-5 rounded-2xl border bg-card p-6 shadow-sm transition-all outline-none hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex items-start justify-between gap-3">
        <FacilityStatusBadge status={f.status} />
        <ArrowUpRight
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden
        />
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-3xl leading-none tracking-wide uppercase">{f.name}</h2>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{[f.area, f.city].filter(Boolean).join(", ") || "No location yet"}</span>
        </p>
      </div>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t pt-4">
        <p className="text-sm">
          <span className="font-display text-3xl leading-none">{f.courts.length}</span>{" "}
          <span className="text-muted-foreground">
            {f.courts.length === 1 ? "court" : "courts"}
            {f.courts.length !== active ? ` · ${active} active` : ""}
          </span>
        </p>
        <div className="flex flex-wrap justify-end gap-1.5">
          {f.sports.map((s) => (
            <span key={s} className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              {SPORT_LABELS[s]}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
