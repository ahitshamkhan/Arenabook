import type { Metadata } from "next";
import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { MyBookings } from "@/components/booking/my-bookings";
import { Muted, PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "My Bookings" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-PRF-004. The list reads its tab and filter from the URL, so it sits
// inside Suspense.
export default function BookingsPage() {
  return (
    <div className="pb-16">
      <RequireAuth role="USER">
        <div className="flex flex-col gap-8">
          <PageHeader
            title={
              <>
                <Muted>My</Muted> bookings
              </>
            }
            description="Track your requests, confirmed sessions and past games."
          />
          <Suspense fallback={<LoadingState label="Loading your bookings…" />}>
            <MyBookings />
          </Suspense>
        </div>
      </RequireAuth>
    </div>
  );
}
