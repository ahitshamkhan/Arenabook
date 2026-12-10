"use client";

// Client component: greets the signed-in user and loads their bookings.

import Link from "next/link";
import { ArrowRight, CalendarDays, CalendarPlus, Clock, MapPin, Search } from "lucide-react";

import { firstName } from "@/components/auth/account-controls";
import { useAuth } from "@/components/auth/auth-provider";
import { BookingLinkRow } from "@/components/booking/booking-link-row";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { SportPhoto } from "@/components/facilities/sport-photo";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Booking } from "@/lib/api/models";
import { listMyBookings } from "@/lib/api/services/bookings";
import { useResource } from "@/lib/hooks/use-resource";
import { formatMoney } from "@/lib/money";
import { loadPastBookings } from "@/lib/my-bookings";
import { formatLocalDate, formatLocalTime, toLocalParts } from "@/lib/time";

const UPCOMING_SHOWN = 6;
const RECENT_SHOWN = 3;

async function loadDashboard() {
  const [upcoming, past] = await Promise.all([
    listMyBookings({ status: "upcoming", page: 1, page_size: UPCOMING_SHOWN }),
    loadPastBookings(),
  ]);
  return { upcoming: upcoming.items, upcomingTotal: upcoming.total, recent: past.slice(0, RECENT_SHOWN) };
}

export function CustomerDashboard() {
  const { user } = useAuth();
  const { state, reload, refresh } = useResource(loadDashboard, "dashboard");
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Player dashboard"
        title={
          <>
            Welcome back, <span className="text-primary">{user ? firstName(user) : ""}.</span>
          </>
        }
        description="Your upcoming games, and what happened with the last ones."
        action={
          <>
            <Link href="/facilities" className={buttonVariants({ size: "lg" })}>
              <Search aria-hidden />
              Find a court
            </Link>
            <Link href="/bookings" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <CalendarDays aria-hidden />
              My bookings
            </Link>
          </>
        }
      />
      {state.status === "loading" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <LoadingState key={i} variant="skeleton" label="Loading your bookings…" />
          ))}
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="Couldn't load your bookings" message={getErrorMessage(state.error)} onRetry={reload} />
      ) : state.data.upcoming.length === 0 && state.data.recent.length === 0 ? (
        <EmptyState
          icon={CalendarPlus}
          title="No bookings yet"
          description="Pick a venue, choose a slot and send your first request."
          action={
            <Link href="/facilities" className={buttonVariants()}>
              Find a court
            </Link>
          }
        />
      ) : (
        <>
          <section aria-labelledby="upcoming-heading">
            <SectionHeading
              id="upcoming-heading"
              title="Upcoming"
              href="/bookings"
              link={
                state.data.upcomingTotal > UPCOMING_SHOWN ? `View all ${state.data.upcomingTotal}` : undefined
              }
            />
            {state.data.upcoming.length ? (
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {state.data.upcoming.map((b) => (
                  <li key={b.id}>
                    <UpcomingCard booking={b} refresh={refresh} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="Nothing coming up"
                description="Book your next game and it will show here."
                className="py-10"
              />
            )}
          </section>

          <section aria-labelledby="recent-heading">
            <SectionHeading
              id="recent-heading"
              title={
                <>
                  <Muted>Recent</Muted> activity
                </>
              }
              href="/bookings?tab=past"
              link={state.data.recent.length ? "View history" : undefined}
            />
            {state.data.recent.length ? (
              <ul className="flex flex-col gap-3">
                {state.data.recent.map((b) => (
                  <li key={b.id}>
                    <BookingLinkRow booking={b} refresh={refresh} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed bg-card px-6 py-8 text-center text-sm text-muted-foreground">
                No past bookings yet. Finished and closed ones will appear here.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function SectionHeading({
  id,
  title,
  href,
  link,
}: {
  id: string;
  title: React.ReactNode;
  href: string;
  link?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 id={id} className="font-display text-3xl leading-none tracking-wide uppercase">
        {title}
      </h2>
      {link ? (
        <Link
          href={href}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          {link}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}

function UpcomingCard({ booking: b, refresh }: { booking: Booking; refresh: () => void }) {
  return (
    <Link
      href={`/bookings/${b.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className="relative block h-32 bg-foreground">
        <SportPhoto
          sports={[b.court.sport_code]}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
        <BookingStatusBadge status={b.status} className="absolute top-4 left-4" />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden />
          {b.facility.area}
        </span>
        <span className="mt-1 font-display text-2xl leading-none tracking-wide uppercase group-hover:text-primary">
          {b.facility.name}
        </span>
        <span className="mt-1.5 text-sm text-muted-foreground">
          {b.court.name} · {SPORT_LABELS[b.court.sport_code]}
        </span>
        <span className="mt-4 flex items-start gap-2 text-sm">
          <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            <span className="block font-semibold">{formatLocalDate(toLocalParts(b.start_at).date)}</span>
            {formatLocalTime(b.start_at)} – {formatLocalTime(b.end_at)}
          </span>
        </span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5 text-sm">
          <span className="text-base font-bold">{formatMoney(b.total)}</span>
          {b.status === "PENDING" && b.hold_expires_at ? (
            <HoldCountdown expiresAt={b.hold_expires_at} onExpire={refresh} className="text-[#8a4b0f]" />
          ) : null}
        </span>
      </span>
    </Link>
  );
}
