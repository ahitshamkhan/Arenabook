import type { Metadata } from "next";

import { FacilityList } from "@/components/admin/facility-list";
import { Muted, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Pricing" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// Sidebar shortcut: rates live in each facility's Pricing tab.
export default function AdminPricingPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Court pricing"
        title={
          <>
            <Muted>Pricing</Muted> & Rates
          </>
        }
        description="Pick a facility to set each court's normal and weekend rate."
      />
      <FacilityList tab="pricing" />
    </div>
  );
}
