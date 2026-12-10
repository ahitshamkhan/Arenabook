import type { Metadata } from "next";
import { Suspense } from "react";

import { Explore } from "@/components/facilities/explore";
import { FacilityCardSkeletons } from "@/components/facilities/facility-card";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Explore Facilities" };

// UC-DIS-001/002, from design/explore-facilities. The header is prerendered;
// Explore reads the filters from the URL, so it needs the Suspense boundary.
export default function FacilitiesPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 pt-10 pb-16 sm:px-6 lg:px-8">
      <PageHeader
        eyebrow="Indoor sports venues"
        title="Explore Facilities."
        description="Discover indoor cricket nets, badminton courts, table tennis clubs and padel courts across Islamabad."
      />
      <Suspense fallback={<FacilityCardSkeletons count={3} />}>
        <Explore />
      </Suspense>
    </div>
  );
}
