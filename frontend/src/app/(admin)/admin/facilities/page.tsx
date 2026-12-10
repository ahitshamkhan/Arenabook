import type { Metadata } from "next";

import { FacilityList, NewFacilityButton } from "@/components/admin/facility-list";
import { Muted, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Facilities" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-FAC-001/002: the admin's venues. Data loads in the browser (FacilityList).
export default function AdminFacilitiesPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Venue setup"
        title={
          <>
            <Muted>Your</Muted> Facilities
          </>
        }
        description="Venues you manage. Open one to set up courts, opening hours, pricing and publishing."
        action={<NewFacilityButton />}
      />
      <FacilityList />
    </div>
  );
}
