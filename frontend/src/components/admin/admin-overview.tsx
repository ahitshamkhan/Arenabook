"use client";

// Client component: stats come from session-scoped admin endpoints, loaded in
// the browser; the greeting uses the signed-in user from AuthProvider.

import Link from "next/link";
import { ArrowRight, Building2, CalendarClock, Globe, LayoutGrid, Plus, Tag, Timer } from "lucide-react";

import { firstName } from "@/components/auth/account-controls";
import { useAuth } from "@/components/auth/auth-provider";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { listAdminBookings } from "@/lib/api/services/admin-bookings";
import { listMyFacilities } from "@/lib/api/services/admin-facilities";
import { useResource } from "@/lib/hooks/use-resource";
import { toLocalParts } from "@/lib/time";
import { cn } from "@/lib/utils";

type Stats = {
  facilities: number;
  published: number;
  courts: number;
  activeCourts: number;
  pending: number;
  needsSetup: { id: string; name: string } | null;
  greeting: string;
};

/** Greeting for Islamabad time. Pure. */
export function greetingFor(now: Date): string {
  const hour = Math.floor(toLocalParts(now).minutes / 60);
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

async function loadStats(): Promise<Stats> {
  const [facilities, pending] = await Promise.all([
    listMyFacilities(),
    listAdminBookings({ status: "PENDING", page_size: 1 }),
  ]);
  const all = facilities.items;
  const courts = all.flatMap((f) => f.courts);
  const draft = all.find((f) => f.status !== "PUBLISHED");
  return {
    facilities: all.length,
    published: all.filter((f) => f.status === "PUBLISHED").length,
    courts: courts.length,
    activeCourts: courts.filter((c) => c.is_active).length,
    pending: pending.total,
    needsSetup: draft ? { id: draft.id, name: draft.name } : null,
    greeting: greetingFor(new Date()),
  };
}

export function AdminOverview() {
  const { user } = useAuth();
  const { state, reload } = useResource(loadStats, "overview");
  const name = user ? firstName(user) : "";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Facility operations"
        title={
          state.status === "success" ? (
            <>
              <Muted>{state.data.greeting},</Muted> {name}
            </>
          ) : (
            "Overview"
          )
        }
        description="Your venues at a glance, and shortcuts to the setup you'll use most."
        action={
          <Link href="/admin/facilities/new" className={buttonVariants({ size: "lg" })}>
            <Plus aria-hidden />
            New facility
          </Link>
        }
      />

      {state.status === "loading" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <LoadingState key={i} variant="skeleton" lines={1} label="Loading stats…" />
          ))}
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="Couldn't load your stats" message={getErrorMessage(state.error)} onRetry={reload} />
      ) : (
        <>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Building2} label="Facilities" value={state.data.facilities} unit={state.data.facilities === 1 ? "venue" : "venues"} />
            <StatCard icon={Globe} label="Published" value={state.data.published} unit={`of ${state.data.facilities}`} />
            <StatCard
              icon={LayoutGrid}
              label="Courts"
              value={state.data.courts}
              unit={state.data.courts === state.data.activeCourts ? "all active" : `${state.data.activeCourts} active`}
            />
            <StatCard
              icon={Timer}
              label="Pending bookings"
              value={state.data.pending}
              unit="awaiting approval"
              dark
              href="/admin/bookings?tab=pending"
            />
          </ul>

          {state.data.needsSetup ? (
            <Link
              href={`/admin/facilities/${state.data.needsSetup.id}?tab=publish`}
              className="group flex flex-col gap-3 rounded-2xl border border-[#f3c9a3] bg-[#fff8f2] p-5 transition-colors hover:bg-[#fff1e6] sm:flex-row sm:items-center"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#d9822b] text-white">
                <Globe className="size-5" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{state.data.needsSetup.name} isn&apos;t live yet</span>
                <span className="block text-sm text-muted-foreground">
                  Finish its setup checklist and publish it so players can book.
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                Open checklist
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          ) : null}
        </>
      )}

      <section>
        <h2 className="mb-4 font-display text-3xl leading-none tracking-wide uppercase">Quick links</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <QuickLink href="/admin/facilities" icon={Building2} title="Manage facilities" text="Details, courts and publishing." />
          <QuickLink href="/admin/schedule" icon={CalendarClock} title="Opening hours" text="Facility hours and court schedules." />
          <QuickLink href="/admin/pricing" icon={Tag} title="Court pricing" text="Normal and weekend rates." />
          <QuickLink href="/admin/bookings?tab=pending" icon={Timer} title="Booking requests" text="Approve or reject requests." />
        </ul>
      </section>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  dark,
  href,
}: {
  icon: typeof Building2;
  label: string;
  value: number;
  unit: string;
  dark?: boolean;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className={cn("text-xs font-bold tracking-[0.08em] uppercase", dark ? "text-accent" : "text-muted-foreground")}>
          {label}
        </p>
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full",
            dark ? "bg-white/10 text-accent" : "bg-muted text-primary",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-6 flex items-baseline gap-2">
        <span className={cn("font-display text-6xl leading-none", dark && "text-accent")}>{value}</span>
        <span className={cn("text-sm", dark ? "text-sidebar-muted-foreground" : "text-muted-foreground")}>{unit}</span>
      </p>
    </>
  );
  const className = cn(
    "block h-full rounded-2xl p-5 shadow-sm",
    dark ? "bg-surface-dark text-white" : "border bg-card",
    href && "transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 outline-none",
  );
  return (
    <li>
      {href ? (
        <Link href={href} className={className}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: string;
  icon: typeof Building2;
  title: string;
  text: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full items-start gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-colors outline-none hover:border-primary/30 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-mint text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 font-semibold">
            {title}
            <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
          </span>
          <span className="block text-sm text-muted-foreground">{text}</span>
        </span>
      </Link>
    </li>
  );
}
