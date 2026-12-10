"use client";

// Client component: renders inside BookingLoader with a live countdown.

import Link from "next/link";
import { CalendarDays, Check, Clock, LayoutGrid, Search, Ticket, Wallet } from "lucide-react";

import { BookingLoader, type BookingViewProps } from "@/components/booking/booking-loader";
import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { buttonVariants } from "@/components/ui/button";
import { BOOKING_STATUS_LABELS, SPORT_LABELS } from "@/lib/api/labels";
import { formatMoney } from "@/lib/money";
import { formatSession } from "@/lib/time";
import { cn } from "@/lib/utils";

export function BookingSubmitted() {
  return <BookingLoader>{(props) => <Submitted {...props} />}</BookingLoader>;
}

const STEPS = [
  { title: "Request received", text: "We sent it to the facility." },
  { title: "Facility decides", text: "They approve or reject it while the slot is held. If they don't answer in time, the request expires." },
  { title: "Play, then pay", text: "Once it's confirmed, turn up and play. You pay after your session." },
];

function Submitted({ booking: b, refresh }: BookingViewProps) {
  const pending = b.status === "PENDING";
  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-8">
      <section className="rounded-3xl bg-surface-dark px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-16">
        <BookingStatusBadge status={b.status} />
        <h1 className="mt-5 font-display text-5xl leading-none tracking-wide uppercase sm:text-7xl">
          {pending ? (
            <>
              Booking request <span className="text-accent">submitted.</span>
            </>
          ) : (
            // The page can be reopened later, after the facility has answered.
            <>
              Booking <span className="text-accent">{BOOKING_STATUS_LABELS[b.status]}.</span>
            </>
          )}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base text-white/80">
          {pending ? (
            <>
              Your request is with <span className="font-semibold text-white">{b.facility.name}</span>. We&apos;re
              holding the slot while they decide.
            </>
          ) : (
            "This request has been answered or closed. Open the booking for the details."
          )}
        </p>
        {pending && b.hold_expires_at ? (
          <HoldCountdown
            expiresAt={b.hold_expires_at}
            onExpire={refresh}
            className="mt-8 rounded-full bg-white/10 px-6 py-3 text-lg text-accent"
          />
        ) : null}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="details-heading" className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <h2 id="details-heading" className="font-display text-3xl leading-none tracking-wide uppercase">
            Reservation details
          </h2>
          <dl className="mt-5 flex flex-col gap-3">
            <Item icon={CalendarDays} label="Date & time" value={formatSession(b.start_at, b.end_at)} />
            <Item
              icon={LayoutGrid}
              label="Court"
              value={`${b.court.name} (${SPORT_LABELS[b.court.sport_code]})`}
              note={`${b.facility.name}, ${b.facility.area}`}
            />
            <Item icon={Wallet} label="Total, paid after you play" value={formatMoney(b.total)} />
          </dl>
        </section>

        <div className="flex flex-col gap-6">
          {pending ? (
            <section aria-labelledby="next-heading" className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
              <h2 id="next-heading" className="font-display text-3xl leading-none tracking-wide uppercase">
                What happens next
              </h2>
              <ol className="mt-5 flex flex-col gap-5">
                {STEPS.map((step, i) => (
                  <li key={step.title} className="flex gap-4" aria-current={i === 1 ? "step" : undefined}>
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                        i < 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        i === 1 && "ring-4 ring-brand-mint",
                      )}
                    >
                      {i === 0 ? <Check className="size-4" /> : i === 1 ? <Clock className="size-4" /> : i + 1}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{step.title}</span>
                      <span className="block text-sm text-muted-foreground">{step.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          <div className="flex flex-col gap-3">
            <Link href={`/bookings/${b.id}`} className={buttonVariants({ variant: "dark", size: "lg" })}>
              <Ticket aria-hidden />
              View this booking
            </Link>
            <Link href="/bookings" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <CalendarDays aria-hidden />
              My bookings
            </Link>
            <Link href="/facilities" className={buttonVariants({ variant: "outline", size: "lg" })}>
              <Search aria-hidden />
              Explore more facilities
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Item({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-xl bg-muted p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
        <dd className="text-sm font-semibold">
          {value}
          {note ? <span className="block font-normal text-muted-foreground">{note}</span> : null}
        </dd>
      </div>
    </div>
  );
}
