import type { Metadata } from "next";
import { Building2 } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Facilities" };

export default function AdminFacilitiesPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Facilities"
        description="Your venues, courts and operating hours."
      />
      <PlaceholderCard icon={Building2} title="No facilities yet">
        Facility and court management arrives with the venue setup feature.
      </PlaceholderCard>
    </div>
  );
}
