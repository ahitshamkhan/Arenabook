import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "My Bookings" };

export default function BookingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="My Bookings"
        description="Track your booking requests, confirmations and past games."
      />
      <PlaceholderCard icon={CalendarDays} title="No bookings yet">
        Booking requests you make will be listed here.
      </PlaceholderCard>
    </div>
  );
}
