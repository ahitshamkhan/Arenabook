import type { Metadata } from "next";
import { Tag } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Pricing" };

export default function AdminPricingPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Pricing"
        description="Hourly rates and weekend pricing for each court."
      />
      <PlaceholderCard icon={Tag} title="No pricing rules">
        Base rates and weekend pricing arrive with the pricing feature.
      </PlaceholderCard>
    </div>
  );
}
