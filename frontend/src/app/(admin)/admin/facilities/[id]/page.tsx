import type { Metadata } from "next";
import { Suspense } from "react";

import { FacilityWorkspace } from "@/components/admin/facility-workspace";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Facility setup" };

// UC-FAC-002 to 005, UC-SCH-001/002, UC-PRC-001/003: one workspace per facility.
// The id is a runtime param (no generateStaticParams), so the client
// workspace that reads it sits inside Suspense, as Cache Components requires.
export default function FacilityPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading facility…" />}>
      <FacilityWorkspace />
    </Suspense>
  );
}
