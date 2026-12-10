"use client";

// Client component: pending rows show a live countdown.

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Booking } from "@/lib/api/models";
import { formatMoney } from "@/lib/money";
import { formatLocalDate, formatLocalTime, toLocalParts } from "@/lib/time";

/** One of the customer's bookings as a row linking to its details. */
export function BookingLinkRow({ booking: b, refresh }: { booking: Booking; refresh: () => void }) {
  // A row in "Past" that is still CONFIRMED has ended but isn't closed yet.
  const ended = b.status === "CONFIRMED" && new Date(b.end_at) <= new Date();
  return (
    <Link
      href={`/bookings/${b.id}`}
      className="group grid gap-x-6 gap-y-3 rounded-2xl border bg-card p-5 shadow-sm transition-colors outline-none hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_7rem_minmax(0,1.2fr)_auto] lg:items-center"
    >
      <span className="min-w-0">
        <span className="block break-words font-semibold group-hover:text-primary">{b.facility.name}</span>
        <span className="block break-words text-sm text-muted-foreground">
          {b.court.name} · {SPORT_LABELS[b.court.sport_code]}
        </span>
      </span>
      <span className="text-sm">
        <span className="block font-semibold">{formatLocalDate(toLocalParts(b.start_at).date)}</span>
        <span className="block text-muted-foreground">
          {formatLocalTime(b.start_at)} – {formatLocalTime(b.end_at)}
        </span>
      </span>
      <span className="font-semibold">{formatMoney(b.total)}</span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <BookingStatusBadge status={b.status} />
        {b.status === "PENDING" && b.hold_expires_at ? (
          <HoldCountdown expiresAt={b.hold_expires_at} onExpire={refresh} className="text-[#8a4b0f]" />
        ) : null}
        {ended ? <span className="text-xs text-muted-foreground">Session ended</span> : null}
      </span>
      <ChevronRight className="hidden size-5 text-muted-foreground lg:block" aria-hidden />
    </Link>
  );
}
