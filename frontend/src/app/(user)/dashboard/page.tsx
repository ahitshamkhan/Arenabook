import type { Metadata } from "next";

import { RequireAuth } from "@/components/auth/require-auth";
import { CustomerDashboard } from "@/components/booking/customer-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-PRF-003, from design/customer-dashboard, in the shared top-nav layout.
// Players only: admins can't book, so they're pointed to the admin area.
export default function DashboardPage() {
  return (
    <div className="pb-16">
      <RequireAuth role="USER">
        <CustomerDashboard />
      </RequireAuth>
    </div>
  );
}
