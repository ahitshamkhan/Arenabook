import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingSubmitted } from "@/components/booking/booking-submitted";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Request submitted" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// Step 3 of booking, from design/booking-request-submitted.
export default function BookingSubmittedPage() {
  return (
    <div className="pb-16">
      <Suspense fallback={<LoadingState label="Loading booking…" />}>
        <BookingSubmitted />
      </Suspense>
    </div>
  );
}
