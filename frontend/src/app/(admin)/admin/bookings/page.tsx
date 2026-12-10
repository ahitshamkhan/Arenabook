import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminBookings } from "@/components/admin/bookings-list";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Bookings" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-BKG-002 to 005, 007 and 008, from design/bookings-and-requests. The list
// reads its tab and filters from the URL, so it sits inside Suspense.
export default function AdminBookingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Booking desk"
        title={
          <>
            <Muted>Bookings</Muted> &amp; requests
          </>
        }
        description="Answer requests before their hold ends, then close sessions after they're played."
      />
      <Suspense fallback={<LoadingState label="Loading bookings…" />}>
        <AdminBookings />
      </Suspense>
    </div>
  );
}
