import type { Metadata } from "next";
import { Suspense } from "react";

import { FacilityDetail } from "@/components/facilities/facility-detail";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Facility details" };

// UC-DIS-003, from design/smashzone-sports-complex. The id is a runtime param,
// so the client component that reads it sits inside Suspense.
export default function FacilityPage() {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<LoadingState label="Loading facility…" />}>
        <FacilityDetail />
      </Suspense>
    </div>
  );
}
