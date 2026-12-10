"use client";

// Client component: reads the id with useParams and loads the facility in the
// browser. Shared by the detail, slot picker and review pages.

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { MapPinOff } from "lucide-react";

import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import type { Facility } from "@/lib/api/models";
import { getFacility } from "@/lib/api/services/facilities";
import { useResource } from "@/lib/hooks/use-resource";

type Render = (facility: Facility) => ReactNode;

export function FacilityLoader({ children }: { children: Render }) {
  const { id } = useParams<{ id: string }>();
  return (
    <Loaded key={id} id={id}>
      {children}
    </Loaded>
  );
}

function Loaded({ id, children }: { id: string; children: Render }) {
  const { state, reload } = useResource(() => getFacility(id), id);
  if (state.status === "loading") return <LoadingState label="Loading facility…" />;
  if (state.status === "error") {
    const { error } = state;
    // 404: missing or not published. 422: the id in the URL isn't a valid UUID.
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) {
      return <FacilityNotFound />;
    }
    return <ErrorState title="Couldn't load this facility" message={getErrorMessage(error)} onRetry={reload} />;
  }
  return children(state.data);
}

function FacilityNotFound() {
  return (
    <EmptyState
      icon={MapPinOff}
      title="We couldn't find that facility"
      description="The link may be wrong, or the venue isn't taking bookings on ArenaBook right now."
      action={
        <Link href="/facilities" className={buttonVariants()}>
          Explore other facilities
        </Link>
      }
    />
  );
}
