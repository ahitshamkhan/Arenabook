"use client";

// Client component: tab and filters live in the URL, and the bookings come
// from session-scoped admin endpoints.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, X } from "lucide-react";

import { BookingRow } from "@/components/admin/booking-row";
import { labelClass } from "@/components/forms/form-parts";
import { Pagination } from "@/components/layout/pagination";
import { TabLinks } from "@/components/layout/tab-links";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getErrorMessage } from "@/lib/api/errors";
import { fetchAll, pageOf } from "@/lib/api/fetch-all";
import type { AdminBooking, BookingStatus } from "@/lib/api/models";
import { listAdminBookings } from "@/lib/api/services/admin-bookings";
import { listMyFacilities } from "@/lib/api/services/admin-facilities";
import type { Paginated } from "@/lib/api/types";
import { useResource } from "@/lib/hooks/use-resource";
import { isLocalDate } from "@/lib/time";

const PAGE_SIZE = 10;
const ALL = "all";

type Tab = "pending" | "confirmed" | "past";
const TABS: { value: Tab; label: string; statuses: BookingStatus[]; empty: string }[] = [
  { value: "pending", label: "Pending", statuses: ["PENDING"], empty: "New requests appear here for you to approve or reject." },
  { value: "confirmed", label: "Confirmed", statuses: ["CONFIRMED"], empty: "Bookings you approve appear here until they're completed." },
  {
    value: "past",
    label: "Past",
    statuses: ["COMPLETED", "NO_SHOW", "REJECTED", "WITHDRAWN", "EXPIRED"],
    empty: "Completed, rejected, withdrawn and expired bookings appear here.",
  },
];

type Filters = { tab: Tab; facility: string; date: string; page: number };

/** Shareable URL for a tab and its filters. Pure. */
export function adminBookingsHref({ tab, facility, date, page }: Filters): string {
  const query = new URLSearchParams({ tab });
  if (facility) query.set("facility", facility);
  if (date) query.set("date", date);
  if (page > 1) query.set("page", String(page));
  return `/admin/bookings?${query}`;
}

/**
 * The API filters by one status at a time. Single-status tabs use its
 * pagination directly; Past covers several, so every status is fetched, merged
 * newest session first, and paged here.
 */
async function loadBookings({ tab, facility, date, page }: Filters): Promise<Paginated<AdminBooking>> {
  const { statuses } = TABS.find((t) => t.value === tab)!;
  const query = { facility_id: facility || undefined, date: date || undefined };
  if (statuses.length === 1) {
    return listAdminBookings({ ...query, status: statuses[0], page, page_size: PAGE_SIZE });
  }
  const all = (await Promise.all(statuses.map((status) => fetchAll((paging) => listAdminBookings({ ...query, status, ...paging }))))).flat();
  all.sort((a, b) => b.start_at.localeCompare(a.start_at));
  return pageOf(all, page, PAGE_SIZE);
}

export function AdminBookings() {
  const params = useSearchParams();
  const router = useRouter();
  const facilities = useResource(() => listMyFacilities().then((r) => r.items), "facilities");
  const tabParam = params.get("tab");
  const dateParam = params.get("date") ?? "";
  const pageParam = Number(params.get("page"));
  const filters: Filters = {
    tab: TABS.find((t) => t.value === tabParam)?.value ?? "pending",
    facility: params.get("facility") ?? "",
    date: isLocalDate(dateParam) ? dateParam : "",
    page: Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1,
  };
  const filtered = !!filters.facility || !!filters.date;
  const go = (patch: Partial<Filters>) =>
    router.replace(adminBookingsHref({ ...filters, page: 1, ...patch }), { scroll: false });

  const options = [
    { value: ALL, label: "All facilities" },
    ...(facilities.state.status === "success"
      ? facilities.state.data.map((f) => ({ value: f.id, label: f.name }))
      : []),
  ];

  return (
    <div className="flex flex-col gap-6 pb-14">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <TabLinks
          label="Booking status"
          tabs={TABS}
          current={filters.tab}
          hrefFor={(tab) => adminBookingsHref({ ...filters, tab, page: 1 })}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          {/* gap, not space-y: Select adds a hidden input that space-y would give a margin. */}
          <div className="flex flex-col gap-1.5 sm:w-64">
            <label htmlFor="booking-facility" className={labelClass}>
              Facility
            </label>
            <Select
              items={options}
              value={filters.facility || ALL}
              onValueChange={(value) => go({ facility: value === ALL ? "" : String(value) })}
              disabled={facilities.state.status !== "success"}
            >
              <SelectTrigger id="booking-facility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5 sm:w-48">
            <label htmlFor="booking-date" className={labelClass}>
              Session date
            </label>
            <Input id="booking-date" type="date" value={filters.date} onChange={(e) => go({ date: e.target.value })} />
          </div>
          {filtered ? (
            <Button variant="ghost" className="h-12" onClick={() => go({ facility: "", date: "" })}>
              <X aria-hidden />
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      <Results key={adminBookingsHref(filters)} filters={filters} filtered={filtered} />
    </div>
  );
}

function Results({ filters, filtered }: { filters: Filters; filtered: boolean }) {
  const { state, reload, refresh, setData } = useResource(() => loadBookings(filters), "bookings");
  const tab = TABS.find((t) => t.value === filters.tab)!;

  if (state.status === "loading") {
    return (
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <LoadingState key={i} variant="skeleton" lines={2} label="Loading bookings…" />
        ))}
      </div>
    );
  }
  if (state.status === "error") {
    return <ErrorState title="Couldn't load bookings" message={getErrorMessage(state.error)} onRetry={reload} />;
  }

  const data = state.data;
  if (data.items.length === 0) {
    // Also reached by acting on the last booking of a later page.
    const pastEnd = data.total > 0;
    const firstPage = adminBookingsHref({ ...filters, page: 1 });
    return (
      <EmptyState
        icon={CalendarDays}
        title={
          pastEnd ? "Nothing on this page" : filtered ? "No bookings match" : `No ${tab.label.toLowerCase()} bookings`
        }
        description={
          pastEnd ? "There are more bookings on the first page." : filtered ? "Try another facility or date." : tab.empty
        }
        action={
          pastEnd ? (
            <Link href={firstPage} className={buttonVariants()}>
              Back to first page
            </Link>
          ) : undefined
        }
      />
    );
  }

  /** Shows the new status on the row straight away, then re-fetches so it moves to its tab. */
  function patchRow(id: string, patch: Partial<AdminBooking>) {
    setData({ ...data, items: data.items.map((b) => (b.id === id ? { ...b, ...patch } : b)) });
    refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{data.total}</span>{" "}
        {data.total === 1 ? "booking" : "bookings"}
      </p>
      <ul className="flex flex-col gap-4">
        {data.items.map((b) => (
          <li key={b.id}>
            <BookingRow
              booking={b}
              // A row that just changed is about to leave this tab: show no actions on it.
              actionable={tab.statuses.includes(b.status)}
              onPatch={patchRow}
              refresh={refresh}
            />
          </li>
        ))}
      </ul>
      <Pagination
        page={filters.page}
        pageSize={PAGE_SIZE}
        total={data.total}
        shown={data.items.length}
        hrefFor={(page) => adminBookingsHref({ ...filters, page })}
      />
    </div>
  );
}
