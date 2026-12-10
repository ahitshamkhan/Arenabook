"use client";

// Client component: reads the selection from the URL, loads a fresh quote and
// submits the booking request.

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ArrowLeft, CalendarDays, CalendarX2, CircleCheck, Clock, Loader2, Send } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { PriceBreakdown } from "@/components/booking/price-breakdown";
import { FacilityLoader } from "@/components/facilities/facility-loader";
import { SportPhoto } from "@/components/facilities/sport-photo";
import { FormNotice } from "@/components/forms/form-parts";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { changedQuoteFrom, hasCode } from "@/lib/api/booking-errors";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court, Facility, Quote } from "@/lib/api/models";
import { getQuote } from "@/lib/api/services/availability";
import { createBooking } from "@/lib/api/services/bookings";
import { bookHref, DURATIONS } from "@/lib/booking-url";
import { useResource } from "@/lib/hooks/use-resource";
import { openingDateOf } from "@/lib/hours";
import { formatMoney } from "@/lib/money";
import { formatLocalDate, formatLocalTime, parseUtcInstant, toIsoUtc, toLocalParts } from "@/lib/time";

const RULES = [
  "The facility must approve your request",
  "We hold this slot for 30 minutes or until the session starts, whichever is earlier",
  "You can withdraw while it is pending",
];

export function ReviewRequest() {
  return <FacilityLoader>{(facility) => <Selection facility={facility} />}</FacilityLoader>;
}

/** Checks the URL before asking for a price. */
function Selection({ facility }: { facility: Facility }) {
  const params = useSearchParams();
  const court = facility.courts.find((c) => c.id === params.get("court"));
  const start = parseUtcInstant(params.get("start"));
  const end = parseUtcInstant(params.get("end"));
  const duration = start && end ? DURATIONS.find((d) => d === (end.getTime() - start.getTime()) / 60_000) : undefined;

  if (!court || !start || !end || !duration) {
    return (
      <EmptyState
        icon={CalendarX2}
        title="Pick a slot first"
        description="This link doesn't contain a complete court and time selection."
        action={
          <Link href={bookHref(facility.id, { court: court?.id })} className={buttonVariants()}>
            Choose a slot
          </Link>
        }
      />
    );
  }

  const request = { court, start: toIsoUtc(start), end: toIsoUtc(end), duration };
  const picker = { court: court.id, duration, date: openingDateOf(facility.hours, start) };
  return (
    <Review
      key={`${court.id}:${request.start}:${request.end}`}
      facility={facility}
      request={request}
      // Back keeps the slot selected; after a conflict the slot is dropped.
      backHref={bookHref(facility.id, { ...picker, start: request.start })}
      otherSlotHref={bookHref(facility.id, picker)}
    />
  );
}

type Request = { court: Court; start: string; end: string; duration: number };
type Conflict = { title: string; description: string };

const SLOT_TAKEN: Conflict = {
  title: "This slot was just taken",
  description: "Someone else booked it first, so nothing was requested. Pick another time and try again.",
};
const OWN_OVERLAP: Conflict = {
  title: "You already have a booking at this time",
  description:
    "One of your pending or confirmed bookings overlaps this session, even if it's on another court. Pick a different time, or withdraw the other request first.",
};

function Review({
  facility,
  request,
  backHref,
  otherSlotHref,
}: {
  facility: Facility;
  request: Request;
  backHref: string;
  otherSlotHref: string;
}) {
  const { court, start, end, duration } = request;
  const router = useRouter();
  const { refresh: refreshSession } = useAuth();
  const { state, reload, setData } = useResource(() => getQuote(court.id, { start_at: start, end_at: end }), "quote");
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [message, setMessage] = useState("");
  const [priceChange, setPriceChange] = useState<{ from: Quote; to: Quote } | null>(null);

  /** `shown` is always a quote the customer can see: on the page, or as the new total in the dialog. */
  async function submit(shown: Quote) {
    setSubmitting(true);
    setMessage("");
    try {
      const booking = await createBooking({
        court_id: court.id,
        start_at: start,
        end_at: end,
        expected_total: shown.total,
      });
      // replace: Back must not return to a page that could submit again.
      router.replace(`/bookings/${booking.id}/submitted`);
      return; // Keep the spinner until the next page renders.
    } catch (err) {
      const changed = changedQuoteFrom(err);
      if (changed) {
        setPriceChange({ from: shown, to: changed });
      } else {
        setPriceChange(null);
        if (hasCode(err, "PRICE_CHANGED")) {
          // No usable quote in the error: show a fresh one, and let the customer decide.
          setMessage("The price for this slot has changed. Please check the new total below.");
          reload();
        } else if (hasCode(err, "SLOT_TAKEN", "SLOT_UNAVAILABLE")) setConflict(SLOT_TAKEN);
        else if (hasCode(err, "OVERLAPS_OWN_BOOKING")) setConflict(OWN_OVERLAP);
        else {
          setMessage(getErrorMessage(err));
          // Session ended: re-checking it sends the visitor to sign in and back here.
          if (err instanceof ApiError && err.status === 401) void refreshSession();
        }
      }
    }
    setSubmitting(false);
  }

  function accept() {
    if (!priceChange) return;
    setData(priceChange.to);
    void submit(priceChange.to);
  }

  function decline() {
    if (!priceChange || submitting) return;
    setData(priceChange.to);
    setMessage(`The price is now ${formatMoney(priceChange.to.total)}. Nothing has been requested.`);
    setPriceChange(null);
  }

  if (conflict) {
    return <ConflictState conflict={conflict} href={otherSlotHref} />;
  }
  if (state.status === "error") {
    return hasCode(state.error, "SLOT_UNAVAILABLE") ? (
      <ConflictState
        conflict={{ title: "This slot is no longer available", description: "It was taken or has already started. Pick another time." }}
        href={otherSlotHref}
      />
    ) : (
      <ErrorState title="Couldn't get the price" message={getErrorMessage(state.error)} onRetry={reload} />
    );
  }

  const quote = state.status === "success" ? state.data : null;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Link
          href={backHref}
          className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to court selection
        </Link>
        <PageHeader
          eyebrow="Step 2 of 3"
          title={
            <>
              <Muted>Review</Muted> &amp; request booking
            </>
          }
          description="Check the details, then send your request to the facility."
        />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-label="Session" className="overflow-hidden rounded-3xl border bg-card shadow-sm">
            <div className="relative h-40 bg-foreground">
              <SportPhoto sports={[court.sport_code]} sizes="(min-width: 1024px) 60vw, 100vw" />
            </div>
            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold tracking-[0.08em] text-primary uppercase">{SPORT_LABELS[court.sport_code]}</p>
              <h2 className="mt-1 font-display text-4xl leading-none tracking-wide uppercase">{court.name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{facility.name}</span>
                <span className="block">
                  {facility.address}, {facility.area}, {facility.city}
                </span>
              </p>
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                <Fact icon={CalendarDays} label="Date" value={formatLocalDate(toLocalParts(start).date)} />
                <Fact
                  icon={Clock}
                  label="Time (Islamabad)"
                  value={`${formatLocalTime(start)} – ${formatLocalTime(end)}`}
                  note={`${duration} minutes`}
                />
              </dl>
            </div>
          </section>

          <section aria-labelledby="rules-heading" className="rounded-3xl border bg-brand-mint/30 p-6 sm:p-8">
            <h2 id="rules-heading" className="font-display text-3xl leading-none tracking-wide uppercase">
              How requests work
            </h2>
            <ul className="mt-5 flex flex-col gap-3 text-sm">
              {RULES.map((rule) => (
                <li key={rule} className="flex items-start gap-3">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {rule}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside
          aria-label="Price"
          className="rounded-3xl bg-surface-dark p-6 text-white shadow-lg sm:p-8 lg:sticky lg:top-28"
        >
          <h2 className="font-display text-3xl leading-none tracking-wide uppercase">Price breakdown</h2>
          {quote ? (
            <PriceBreakdown price={quote} />
          ) : (
            <LoadingState label="Getting the latest price…" className="mt-6 border-white/10 bg-white/5 py-10" />
          )}
          {message ? (
            <FormNotice tone="error" className="mt-5 bg-card">
              <p>{message}</p>
            </FormNotice>
          ) : null}
          <Button
            size="lg"
            className="mt-6 w-full bg-brand-teal text-white hover:bg-primary"
            disabled={!quote || submitting}
            aria-busy={submitting || undefined}
            onClick={() => quote && void submit(quote)}
          >
            {submitting ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {submitting ? "Sending request…" : "Request booking"}
          </Button>
          <p className="mt-3 text-center text-xs text-sidebar-muted-foreground">You pay after you play.</p>
        </aside>
      </div>

      <AlertDialog open={priceChange !== null} onOpenChange={(open) => !open && decline()}>
        <AlertDialogContent className="gap-6 rounded-2xl p-6 data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
              The price has changed
            </AlertDialogTitle>
            <AlertDialogDescription>
              The facility updated its rates. Nothing has been requested yet.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {priceChange ? (
            <dl className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-muted p-4">
                <dt className="text-xs font-semibold text-muted-foreground">Old total</dt>
                <dd className="mt-1 font-semibold text-muted-foreground line-through">
                  {formatMoney(priceChange.from.total)}
                </dd>
              </div>
              <div className="rounded-xl bg-brand-mint p-4">
                <dt className="text-xs font-semibold text-primary">New total</dt>
                <dd className="mt-1 text-lg font-bold">{formatMoney(priceChange.to.total)}</dd>
              </div>
            </dl>
          ) : null}
          <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6">
            <Button variant="outline" className="h-11" onClick={decline} disabled={submitting}>
              Cancel
            </Button>
            <Button className="h-11" onClick={accept} disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Accept new price
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ConflictState({ conflict, href }: { conflict: Conflict; href: string }) {
  return (
    <div role="alert">
      <EmptyState
        icon={CalendarX2}
        title={conflict.title}
        description={conflict.description}
        action={
          <Link href={href} className={buttonVariants()}>
            Choose another slot
          </Link>
        }
      />
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Clock;
  label: string;
  value: ReactNode;
  note?: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-muted p-4">
      <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div>
        <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
        <dd className="font-semibold">
          {value}
          {note ? <span className="block text-xs font-normal text-muted-foreground">{note}</span> : null}
        </dd>
      </div>
    </div>
  );
}
