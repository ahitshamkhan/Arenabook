"use client";

// Client component: live countdown, and withdrawing with a confirm dialog.

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CalendarDays, Loader2, MapPin, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { BookingLoader, type BookingViewProps } from "@/components/booking/booking-loader";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { PriceBreakdown } from "@/components/booking/price-breakdown";
import { SportPhoto } from "@/components/facilities/sport-photo";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { bookingChangedMessage, currentStatusFrom, hasCode } from "@/lib/api/booking-errors";
import { getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { BookingStatus } from "@/lib/api/models";
import { withdrawBooking } from "@/lib/api/services/bookings";
import { formatLocalDate, formatLocalDateTime, formatLocalTime, toLocalParts } from "@/lib/time";

const EXPLAIN: Record<BookingStatus, string> = {
  PENDING: "Waiting for the facility to approve your request.",
  CONFIRMED: "You're booked. Turn up and play; you pay after your session.",
  REJECTED: "The facility couldn't accept this request. The slot is free again.",
  WITHDRAWN: "You withdrew this request. The slot is free again.",
  EXPIRED: "The facility didn't answer before the hold ended, so the slot was released.",
  COMPLETED: "This session is finished. Thanks for playing.",
  NO_SHOW: "The facility marked this session as a no-show.",
  CANCELLED: "This booking was cancelled.",
};

export function BookingDetails() {
  return <BookingLoader>{(props) => <Details {...props} />}</BookingLoader>;
}

function Details({ booking: b, onChange, refresh }: BookingViewProps) {
  const minutes = (new Date(b.end_at).getTime() - new Date(b.start_at).getTime()) / 60_000;
  const pending = b.status === "PENDING";
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/bookings"
        className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        My Bookings
      </Link>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="relative overflow-hidden rounded-3xl bg-surface-dark p-6 text-white shadow-lg sm:p-10">
            <div aria-hidden className="absolute inset-0 opacity-20">
              <SportPhoto sports={[b.court.sport_code]} sizes="(min-width: 1024px) 66vw, 100vw" />
            </div>
            <div className="relative">
              <div className="flex flex-wrap items-center gap-3">
                <BookingStatusBadge status={b.status} />
                <span className="text-xs text-white/70">Requested {formatLocalDateTime(b.created_at)}</span>
              </div>
              <h1 className="mt-5 font-display text-5xl leading-none tracking-wide break-words uppercase sm:text-6xl">
                {b.court.name}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-white/80">
                <MapPin className="size-4 text-accent" aria-hidden />
                <Link href={`/facilities/${b.facility.id}`} className="font-semibold text-white hover:underline">
                  {b.facility.name}
                </Link>
                {b.facility.area}
              </p>
              <p className="mt-6 max-w-lg text-base text-white/90">{EXPLAIN[b.status]}</p>
              {pending && b.hold_expires_at ? (
                <HoldCountdown
                  expiresAt={b.hold_expires_at}
                  onExpire={refresh}
                  className="mt-5 rounded-full bg-white/10 px-5 py-2.5 text-accent"
                />
              ) : null}
            </div>
          </section>

          {b.status === "REJECTED" && b.rejection_reason ? (
            <section className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6">
              <h2 className="text-sm font-bold text-destructive">Reason from the facility</h2>
              <p className="mt-1 break-words">{b.rejection_reason}</p>
            </section>
          ) : null}

          <section aria-labelledby="schedule-heading" className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
            <h2
              id="schedule-heading"
              className="flex items-center gap-3 font-display text-3xl leading-none tracking-wide uppercase"
            >
              <CalendarDays className="size-6 text-primary" aria-hidden />
              Schedule
            </h2>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <Fact label="Date" value={formatLocalDate(toLocalParts(b.start_at).date)} />
              <Fact
                label="Time (Islamabad)"
                value={`${formatLocalTime(b.start_at)} – ${formatLocalTime(b.end_at)} (${minutes} min)`}
              />
              <Fact label="Court" value={b.court.name} />
              <Fact label="Sport" value={SPORT_LABELS[b.court.sport_code]} />
            </dl>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <aside aria-label="Price" className="rounded-3xl bg-surface-dark p-6 text-white shadow-lg sm:p-8">
            <h2 className="font-display text-3xl leading-none tracking-wide uppercase">Price breakdown</h2>
            <PriceBreakdown price={b} />
          </aside>
          {pending ? (
            <Withdraw bookingId={b.id} onChange={onChange} refresh={refresh} />
          ) : (
            <Link href="/facilities" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Book another court
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Withdraw({
  bookingId,
  onChange,
  refresh,
}: { bookingId: string } & Pick<BookingViewProps, "onChange" | "refresh">) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function withdraw() {
    setBusy(true);
    try {
      const updated = await withdrawBooking(bookingId);
      toast.success("Request withdrawn", { description: "The slot is free again." });
      onChange(updated); // No longer PENDING, so this component and its dialog unmount.
    } catch (err) {
      setOpen(false);
      setBusy(false);
      if (hasCode(err, "INVALID_STATE")) {
        toast.info(bookingChangedMessage(currentStatusFrom(err)));
        refresh();
      } else {
        toast.error("Couldn't withdraw", { description: getErrorMessage(err) });
      }
    }
  }

  return (
    <section className="rounded-3xl border bg-card p-6 shadow-sm">
      <h2 className="font-display text-2xl leading-none tracking-wide uppercase">Changed your mind?</h2>
      <p className="mt-2 text-sm text-muted-foreground">You can withdraw while the request is pending.</p>
      <Button variant="destructive" size="lg" className="mt-4 w-full" onClick={() => setOpen(true)}>
        <Undo2 aria-hidden />
        Withdraw request
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <AlertDialogContent className="gap-6 rounded-2xl p-6 data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
              Withdraw this request?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The slot is released right away and someone else can book it. You can&apos;t undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6">
            <AlertDialogCancel className="h-11" disabled={busy}>
              Keep request
            </AlertDialogCancel>
            <Button variant="destructive" className="h-11" onClick={withdraw} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
              {busy ? "Withdrawing…" : "Withdraw"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted p-4">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
