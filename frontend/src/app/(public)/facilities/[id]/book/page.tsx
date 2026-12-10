import type { Metadata } from "next";
import { Suspense } from "react";

import { SlotPicker } from "@/components/booking/slot-picker";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Select a slot" };

// UC-SCH-003 and UC-PRC-002, from design/select-court-and-time-slot. Public:
// signing in is only needed to continue to the review page.
export default function BookPage() {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<LoadingState label="Loading facility…" />}>
        <SlotPicker />
      </Suspense>
    </div>
  );
}
