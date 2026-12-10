"use client";

// Client component: loads the first published facilities in the browser
// (the mock backend only exists there) with loading and error states.

import { Building2 } from "lucide-react";

import { FacilityCard, FacilityCardSkeletons } from "@/components/facilities/facility-card";
import { EmptyState, ErrorState } from "@/components/states";
import { getErrorMessage } from "@/lib/api/errors";
import { searchFacilities } from "@/lib/api/services/facilities";
import { useResource } from "@/lib/hooks/use-resource";

const COUNT = 3;

export function FeaturedGrid() {
  const { state, reload } = useResource(
    () => searchFacilities({ city: "Islamabad", page: 1, page_size: COUNT }),
    "featured",
  );
  if (state.status === "loading") return <FacilityCardSkeletons count={COUNT} />;
  if (state.status === "error") {
    return <ErrorState title="Couldn't load venues" message={getErrorMessage(state.error)} onRetry={reload} />;
  }
  if (state.data.items.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="Venues are on their way"
        description="No facilities are published yet. Please check back soon."
      />
    );
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {state.data.items.map((f) => (
        <li key={f.id}>
          <FacilityCard facility={f} />
        </li>
      ))}
    </ul>
  );
}
