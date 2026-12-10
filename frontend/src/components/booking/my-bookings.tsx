"use client";

// Client component: tab, status filter and page live in the URL, and the
// bookings come from a session-scoped endpoint.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";

import { BookingLinkRow } from "@/components/booking/booking-link-row";
import { labelClass } from "@/components/forms/form-parts";
import { Pagination } from "@/components/layout/pagination";
import { TabLinks } from "@/components/layout/tab-links";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/api/errors";
import { pageOf } from "@/lib/api/fetch-all";
import { BOOKING_STATUS_LABELS } from "@/lib/api/labels";
import type { BookingStatus } from "@/lib/api/models";
import { listMyBookings } from "@/lib/api/services/bookings";
import { useResource } from "@/lib/hooks/use-resource";
import { loadPastBookings } from "@/lib/my-bookings";

const PAGE_SIZE = 10;
const ALL = "all";
const TABS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
] as const;
type Tab = (typeof TABS)[number]["value"];

/** CONFIRMED here means the session ended but the facility hasn't closed it. */
const PAST_STATUSES: BookingStatus[] = [
  "COMPLETED",
  "CONFIRMED",
  "NO_SHOW",
  "REJECTED",
  "WITHDRAWN",
  "EXPIRED",
  "CANCELLED",
];
const STATUS_OPTIONS = [
  { value: ALL, label: "All statuses" },
  ...PAST_STATUSES.map((s) => ({ value: s as string, label: s === "CONFIRMED" ? "Session ended" : BOOKING_STATUS_LABELS[s] })),
];

type Filters = { tab: Tab; status: BookingStatus | null; page: number };

/** Shareable URL; defaults are left out. Pure. */
export function myBookingsHref({ tab, status, page }: Filters): string {
  const query = new URLSearchParams();
  if (tab !== "upcoming") query.set("tab", tab);
  if (tab === "past" && status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return `/bookings${qs ? `?${qs}` : ""}`;
}

export function MyBookings() {
  const params = useSearchParams();
  const router = useRouter();
  const pageParam = Number(params.get("page"));
  const filters: Filters = {
    tab: params.get("tab") === "past" ? "past" : "upcoming",
    status: PAST_STATUSES.find((s) => s === params.get("status")) ?? null,
    page: Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1,
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <TabLinks
          label="Bookings"
          tabs={TABS}
          current={filters.tab}
          hrefFor={(tab) => myBookingsHref({ tab, status: null, page: 1 })}
        />
        {filters.tab === "past" ? (
          <div className="flex flex-col gap-1.5 sm:w-56">
            <label htmlFor="booking-status" className={labelClass}>
              Status
            </label>
            <Select
              items={STATUS_OPTIONS}
              value={filters.status ?? ALL}
              onValueChange={(value) =>
                router.replace(
                  myBookingsHref({ tab: "past", status: value === ALL ? null : (value as BookingStatus), page: 1 }),
                  { scroll: false },
                )
              }
            >
              <SelectTrigger id="booking-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      <Results key={myBookingsHref(filters)} filters={filters} />
    </div>
  );
}

async function load({ tab, status, page }: Filters) {
  if (tab === "upcoming") return listMyBookings({ status: "upcoming", page, page_size: PAGE_SIZE });
  const past = await loadPastBookings();
  return pageOf(status ? past.filter((b) => b.status === status) : past, page, PAGE_SIZE);
}

function Results({ filters }: { filters: Filters }) {
  const { state, reload, refresh } = useResource(() => load(filters), "bookings");

  if (state.status === "loading") {
    return (
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <LoadingState key={i} variant="skeleton" lines={1} label="Loading your bookings…" />
        ))}
      </div>
    );
  }
  if (state.status === "error") {
    return <ErrorState title="Couldn't load your bookings" message={getErrorMessage(state.error)} onRetry={reload} />;
  }

  const { items, total } = state.data;
  if (items.length === 0) return <Empty filters={filters} total={total} />;
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{total}</span> {total === 1 ? "booking" : "bookings"}
      </p>
      <ul className="flex flex-col gap-3">
        {items.map((b) => (
          <li key={b.id}>
            <BookingLinkRow booking={b} refresh={refresh} />
          </li>
        ))}
      </ul>
      <Pagination
        page={filters.page}
        pageSize={PAGE_SIZE}
        total={total}
        shown={items.length}
        hrefFor={(page) => myBookingsHref({ ...filters, page })}
      />
    </div>
  );
}

function Empty({ filters, total }: { filters: Filters; total: number }) {
  if (total > 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="Nothing on this page"
        description="This page is past the end of your bookings."
        action={
          <Link href={myBookingsHref({ ...filters, page: 1 })} className={buttonVariants()}>
            Back to first page
          </Link>
        }
      />
    );
  }
  if (filters.status) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No bookings with this status"
        description="Try another status, or show them all."
        action={
          <Link href={myBookingsHref({ ...filters, status: null })} scroll={false} className={buttonVariants()}>
            Show all past bookings
          </Link>
        }
      />
    );
  }
  return filters.tab === "upcoming" ? (
    <EmptyState
      icon={CalendarDays}
      title="No upcoming bookings"
      description="Requests and confirmed sessions appear here until they're played."
      action={
        <Link href="/facilities" className={buttonVariants()}>
          Find a court
        </Link>
      }
    />
  ) : (
    <EmptyState
      icon={CalendarDays}
      title="No past bookings"
      description="Sessions you've played, and requests that were closed, appear here."
    />
  );
}
