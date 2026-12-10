import type { Metadata } from "next";
import { Suspense } from "react";

import { BookingDetails } from "@/components/booking/booking-details";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Booking details" };

// UC-BKG-006, from design/customer-booking-details. The id is a runtime param,
// so the client component that reads it sits inside Suspense.
export default function BookingPage() {
  return (
    <div className="pb-16">
      <Suspense fallback={<LoadingState label="Loading booking…" />}>
        <BookingDetails />
      </Suspense>
    </div>
  );
}
