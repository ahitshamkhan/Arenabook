import type { Metadata } from "next";
import { Clock } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Schedule" };

export default function AdminSchedulePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Schedule"
        description="Operating hours, slots and closures for each court."
      />
      <PlaceholderCard icon={Clock} title="Schedule not configured">
        Court hours and slot rules arrive with the scheduling feature.
      </PlaceholderCard>
    </div>
  );
}
