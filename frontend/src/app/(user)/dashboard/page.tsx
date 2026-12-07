import type { Metadata } from "next";
import { LayoutGrid } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Dashboard"
        description="Your upcoming games and recent activity."
      />
      <PlaceholderCard icon={LayoutGrid} title="Nothing here yet">
        Your upcoming bookings and activity will show up here.
      </PlaceholderCard>
    </div>
  );
}
