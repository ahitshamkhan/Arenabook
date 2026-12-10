"use client";

// Client component: filters are read from the URL (useSearchParams) and the
// results are fetched in the browser, where the mock backend also lives.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, MapPin, Search, SearchX } from "lucide-react";

import { FacilityCard, FacilityCardSkeletons } from "@/components/facilities/facility-card";
import { EmptyState, ErrorState } from "@/components/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import type { SportCode } from "@/lib/api/models";
import { searchFacilities } from "@/lib/api/services/facilities";
import { useResource } from "@/lib/hooks/use-resource";
import { parseSport, sports } from "@/lib/sports";
import { cn } from "@/lib/utils";

const CITY = "Islamabad";
const PAGE_SIZE = 9;

type Filters = { sport: SportCode | null; q: string; page: number };

/** Shareable URL; defaults are left out. Pure. */
export function exploreHref({ sport, q, page }: Filters): string {
  const query = new URLSearchParams();
  if (sport) query.set("sport", sport);
  if (q) query.set("q", q);
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return `/facilities${qs ? `?${qs}` : ""}`;
}

export function Explore() {
  const params = useSearchParams();
  const router = useRouter();
  const pageParam = Number(params.get("page"));
  const filters: Filters = {
    sport: parseSport(params.get("sport")),
    q: (params.get("q") ?? "").trim(),
    page: Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1,
  };

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    router.push(exploreHref({ ...filters, q, page: 1 }), { scroll: false });
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <form
          role="search"
          onSubmit={search}
          className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm md:flex-row md:items-stretch"
        >
          <div className="flex items-center gap-3 rounded-xl bg-background px-4 py-2.5 md:w-64">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
            <div>
              <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">City</span>
              <span className="block text-base font-semibold sm:text-sm">{CITY}, Pakistan</span>
            </div>
          </div>
          <label className="flex flex-1 items-center gap-3 rounded-xl bg-background px-4 py-2.5 focus-within:ring-3 focus-within:ring-ring/30">
            <Search className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Area or venue
              </span>
              <input
                // Remount when the URL changes (back button, clear filters).
                key={filters.q}
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="e.g. F-10 or SmashZone"
                className="w-full bg-transparent text-base font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground sm:text-sm"
              />
            </span>
          </label>
          <Button type="submit" variant="dark" size="lg" className="md:h-auto md:px-8">
            <Search aria-hidden />
            Find Facilities
          </Button>
        </form>

        <nav aria-label="Filter by sport" className="flex flex-wrap gap-2">
          <SportChip filters={filters} sport={null} label="All sports" />
          {sports.map((s) => (
            <SportChip key={s.code} filters={filters} sport={s.code} label={s.name} />
          ))}
        </nav>
      </div>

      {/* Keyed by the filters so old results never show under new ones. */}
      <Results key={exploreHref(filters)} filters={filters} />
    </div>
  );
}

function SportChip({ filters, sport, label }: { filters: Filters; sport: SportCode | null; label: string }) {
  const active = filters.sport === sport;
  return (
    <Link
      href={exploreHref({ ...filters, sport, page: 1 })}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-4 text-xs font-semibold tracking-wider uppercase transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "border-brand-teal bg-brand-teal text-white" : "bg-card hover:border-primary/40 hover:text-primary",
      )}
    >
      {label}
    </Link>
  );
}

function Results({ filters }: { filters: Filters }) {
  const { state, reload } = useResource(
    () =>
      searchFacilities({
        city: CITY,
        sport: filters.sport ?? undefined,
        q: filters.q || undefined,
        page: filters.page,
        page_size: PAGE_SIZE,
      }),
    "results",
  );

  if (state.status === "loading") return <FacilityCardSkeletons count={3} />;
  if (state.status === "error") {
    return (
      <ErrorState title="Couldn't load facilities" message={getErrorMessage(state.error)} onRetry={reload} />
    );
  }

  const { items, total } = state.data;
  if (items.length === 0) {
    // total > 0 means the page number is past the end of a valid search.
    const pastEnd = total > 0;
    const filtered = !!filters.sport || !!filters.q;
    return (
      <EmptyState
        icon={SearchX}
        title={pastEnd ? "Nothing on this page" : "No facilities match"}
        description={
          pastEnd
            ? "This page is past the end of the results."
            : filtered
              ? "Try another sport or area, or clear the filters to see every venue."
              : "No venues are published yet. Please check back soon."
        }
        action={
          pastEnd ? (
            <Link href={exploreHref({ ...filters, page: 1 })} className={buttonVariants()}>
              Back to first page
            </Link>
          ) : filtered ? (
            <Link href="/facilities" scroll={false} className={buttonVariants()}>
              Clear filters
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <section aria-label="Results" className="flex flex-col gap-6">
      <p role="status" className="text-sm text-muted-foreground">
        Showing{" "}
        <span className="font-semibold text-foreground">
          {total} {total === 1 ? "facility" : "facilities"}
        </span>{" "}
        in {CITY}
      </p>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((f) => (
          <li key={f.id}>
            <FacilityCard facility={f} />
          </li>
        ))}
      </ul>
      <Pagination filters={filters} total={total} shown={items.length} />
    </section>
  );
}

function Pagination({ filters, total, shown }: { filters: Filters; total: number; shown: number }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const first = (filters.page - 1) * PAGE_SIZE + 1;
  const step = (page: number, label: React.ReactNode) =>
    page < 1 || page > pages ? (
      <span aria-disabled className={cn(buttonVariants({ variant: "ghost" }), "h-11 opacity-40")}>
        {label}
      </span>
    ) : (
      <Link href={exploreHref({ ...filters, page })} className={cn(buttonVariants({ variant: "ghost" }), "h-11")}>
        {label}
      </Link>
    );
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 rounded-3xl border bg-card px-6 py-3 text-sm sm:flex-row sm:rounded-full"
    >
      <p className="text-muted-foreground">
        Showing{" "}
        <span className="font-semibold text-foreground">
          {first} to {first + shown - 1}
        </span>{" "}
        of {total}
      </p>
      <div className="flex items-center gap-1">
        {step(filters.page - 1, <><ArrowLeft aria-hidden /> Previous</>)}
        <span aria-current="page" className="px-2 font-semibold">
          {filters.page} / {pages}
        </span>
        {step(filters.page + 1, <>Next <ArrowRight aria-hidden /></>)}
      </div>
    </nav>
  );
}
