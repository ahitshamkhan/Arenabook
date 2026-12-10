"use client";

// Client component: requests the quote for the selected slot and handles
// Continue, which depends on the signed-in user.

import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court, Facility, Quote } from "@/lib/api/models";
import { getQuote } from "@/lib/api/services/availability";
import { bookHref, endOf, reviewHref, type Selection } from "@/lib/booking-url";
import { useResource } from "@/lib/hooks/use-resource";
import { formatMoney } from "@/lib/money";
import { formatLocalDate, formatLocalTime, toLocalParts } from "@/lib/time";

type Props = {
  facility: Facility;
  court: Court;
  selection: Selection;
  /** 409 SLOT_UNAVAILABLE: the parent clears the slot and refreshes the grid. */
  onUnavailable: (message: string) => void;
};

/** Dark "Reservation summary" card from design/select-court-and-time-slot. */
export function QuoteSummary(props: Props) {
  const { facility, court, selection } = props;
  const { start, duration } = selection;
  return (
    <aside
      id="summary"
      aria-label="Reservation summary"
      className="scroll-mt-28 rounded-3xl bg-surface-dark p-6 text-white shadow-lg sm:p-8 lg:sticky lg:top-28"
    >
      <h2 className="font-display text-3xl leading-none tracking-wide uppercase">Reservation summary</h2>
      <dl className="mt-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 text-sm">
        <Row label="Venue">
          {facility.name}
          <span className="block font-normal text-sidebar-muted-foreground">
            {facility.area}, {facility.city}
          </span>
        </Row>
        <Row label="Court">
          {court.name}
          <span className="block font-normal text-sidebar-muted-foreground">{SPORT_LABELS[court.sport_code]}</span>
        </Row>
        <Row label="Date & time">
          {start ? (
            <>
              {/* The real calendar date of the session, which can be the day after the one picked. */}
              {formatLocalDate(toLocalParts(start).date)}
              <span className="block">
                {formatLocalTime(start)} – {formatLocalTime(endOf(start, duration))}
              </span>
            </>
          ) : (
            <span className="font-normal text-sidebar-muted-foreground">Pick a slot to see the price.</span>
          )}
        </Row>
      </dl>
      {start ? (
        <LiveQuote key={`${court.id}:${start}:${duration}`} {...props} start={start} />
      ) : (
        <ContinueButton disabled />
      )}
    </aside>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="mb-1 text-xs font-semibold tracking-[0.08em] text-sidebar-muted-foreground uppercase">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function ContinueButton({ disabled, onClick }: { disabled?: boolean; onClick?: () => void }) {
  return (
    <Button
      size="lg"
      disabled={disabled}
      onClick={onClick}
      className="mt-6 w-full bg-brand-teal text-white hover:bg-primary"
    >
      Continue
      <ArrowRight aria-hidden />
    </Button>
  );
}

function LiveQuote({ facility, court, selection, start, onUnavailable }: Props & { start: string }) {
  const router = useRouter();
  const { status } = useAuth();
  const end = endOf(start, selection.duration);
  const { state, reload } = useResource(
    () =>
      getQuote(court.id, { start_at: start, end_at: end }).catch((err: unknown) => {
        if (err instanceof ApiError && err.code === "SLOT_UNAVAILABLE") onUnavailable(getErrorMessage(err));
        throw err;
      }),
    "quote",
  );

  function next() {
    const review = reviewHref(facility.id, court.id, start, end);
    if (status === "authenticated") router.push(review);
    else {
      const here = bookHref(facility.id, { ...selection, court: court.id });
      router.push(`/login?next=${encodeURIComponent(here)}`);
    }
  }

  if (state.status === "loading") {
    return (
      <>
        <p role="status" className="mt-6 flex items-center gap-2 text-sm text-sidebar-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Calculating the price…
        </p>
        <ContinueButton disabled />
      </>
    );
  }
  if (state.status === "error") {
    return (
      <div role="alert" className="mt-6 text-sm">
        <p className="font-semibold">{getErrorMessage(state.error)}</p>
        <Button variant="outline" className="mt-3 h-11 text-foreground" onClick={reload}>
          Try again
        </Button>
        <ContinueButton disabled />
      </div>
    );
  }
  return (
    <>
      <PriceBreakdown quote={state.data} />
      <ContinueButton disabled={status === "loading"} onClick={next} />
      <p className="mt-3 text-center text-xs text-sidebar-muted-foreground">
        {status === "authenticated"
          ? "Nothing is booked yet. You'll review your request next."
          : "You'll sign in first. Your slot choice is kept."}
      </p>
    </>
  );
}

function PriceBreakdown({ quote }: { quote: Quote }) {
  const weekend = quote.price_lines.some((l) => l.label === "Weekend rate");
  return (
    <div className="mt-6 text-sm" aria-live="polite">
      <ul className="flex flex-col gap-3">
        {quote.price_lines.map((line) => (
          <li key={line.label} className="flex items-baseline justify-between gap-4">
            <span>
              <span className="font-semibold">{line.label}</span>
              <span className="block text-xs text-sidebar-muted-foreground">
                {line.hours} hr × {formatMoney(line.rate)}
              </span>
            </span>
            <span className="font-semibold whitespace-nowrap">{formatMoney(line.amount)}</span>
          </li>
        ))}
      </ul>
      {weekend ? (
        <p className="mt-4 rounded-xl bg-accent/10 px-4 py-3 text-xs text-accent">
          The weekend rate applies from Saturday 00:00 to Monday 00:00, Islamabad time.
        </p>
      ) : null}
      <p className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-black/40 px-5 py-4">
        <span className="text-xs font-bold tracking-[0.08em] text-accent uppercase">Total</span>
        <span className="font-display text-4xl leading-none tracking-wide text-accent">{formatMoney(quote.total)}</span>
      </p>
    </div>
  );
}
