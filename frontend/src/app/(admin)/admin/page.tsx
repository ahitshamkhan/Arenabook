import type { Metadata } from "next";
import { LayoutGrid } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Overview"
        description="Today at a glance: bookings, pending requests and court usage."
      />
      <PlaceholderCard icon={LayoutGrid} title="Dashboard coming soon">
        KPIs, the court timeline and pending requests will appear here once bookings are live.
      </PlaceholderCard>
    </div>
  );
}
