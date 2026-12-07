import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Bookings" };

export default function AdminBookingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Bookings"
        description="Approve or reject requests and track today's sessions."
      />
      <PlaceholderCard icon={CalendarDays} title="No booking requests">
        The approval queue and booking roster arrive with the booking lifecycle feature.
      </PlaceholderCard>
    </div>
  );
}
