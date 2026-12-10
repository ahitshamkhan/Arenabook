import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { NewFacility } from "@/components/admin/new-facility";
import { FreshOnReturn } from "@/components/layout/fresh-on-return";
import { Muted, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "New facility" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-FAC-001: create a facility. It starts as DRAFT.
export default function NewFacilityPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <Link
        href="/admin/facilities"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All facilities
      </Link>
      <PageHeader
        eyebrow="Venue setup · Step 1 of 5"
        title={
          <>
            <Muted>New</Muted> Facility
          </>
        }
        description="Start with the basics. It's saved as a draft, so nothing is public until you publish."
      />
      <FreshOnReturn>
        <NewFacility />
      </FreshOnReturn>
    </div>
  );
}
