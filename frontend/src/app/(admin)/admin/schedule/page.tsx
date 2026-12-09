import type { Metadata } from "next";

import { FacilityList } from "@/components/admin/facility-list";
import { Muted, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Schedule" };

// Sidebar shortcut: opening hours live in each facility's Hours tab.
export default function AdminSchedulePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Hours and schedules"
        title={
          <>
            <Muted>Opening</Muted> Hours
          </>
        }
        description="Pick a facility to edit its weekly hours and any court's custom schedule."
      />
      <FacilityList tab="hours" />
    </div>
  );
}
