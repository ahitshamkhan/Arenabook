import type { Metadata } from "next";

import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata: Metadata = {
  // The layout's title template only applies to the routes below it.
  title: { absolute: "Overview | ArenaBook Admin" },
};

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

export default function AdminOverviewPage() {
  return <AdminOverview />;
}
