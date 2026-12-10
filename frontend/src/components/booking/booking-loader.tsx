"use client";

// Client component: reads the booking id with useParams and loads the
// signed-in user's booking. Shared by the submitted and details pages.

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { CalendarX2 } from "lucide-react";

import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import type { Booking } from "@/lib/api/models";
import { getMyBooking } from "@/lib/api/services/bookings";
import { useResource } from "@/lib/hooks/use-resource";

export type BookingViewProps = {
  booking: Booking;
  /** Show the booking returned by an action. */
  onChange: (booking: Booking) => void;
  /** Re-fetch quietly. Stable, so it can be passed to HoldCountdown. */
  refresh: () => void;
};

export function BookingLoader({ children }: { children: (props: BookingViewProps) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Loaded key={id} id={id}>
      {children}
    </Loaded>
  );
}

function Loaded({ id, children }: { id: string; children: (props: BookingViewProps) => ReactNode }) {
  const { state, reload, refresh, setData } = useResource(() => getMyBooking(id), id);
  if (state.status === "loading") return <LoadingState label="Loading booking…" />;
  if (state.status === "error") {
    const { error } = state;
    // 404 also covers someone else's booking; 422 is an id that isn't a UUID.
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
      return (
        <EmptyState
          icon={CalendarX2}
          title="We couldn't find that booking"
          description="The link may be wrong, or the booking belongs to another account."
          action={
            <Link href="/facilities" className={buttonVariants()}>
              Explore facilities
            </Link>
          }
        />
      );
    }
    return <ErrorState title="Couldn't load this booking" message={getErrorMessage(error)} onRetry={reload} />;
  }
  return children({ booking: state.data, onChange: setData, refresh });
}
