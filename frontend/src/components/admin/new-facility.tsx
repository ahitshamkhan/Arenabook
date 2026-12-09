"use client";

// Client component: submits to POST /admin/facilities and navigates to the
// new facility's workspace.

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { FacilityForm } from "@/components/admin/facility-form";
import type { FacilityInput } from "@/lib/api/models";
import { createFacility } from "@/lib/api/services/admin-facilities";

export function NewFacility() {
  const router = useRouter();

  async function create(values: Partial<FacilityInput>) {
    const facility = await createFacility(values as FacilityInput);
    toast.success("Facility created as a draft", {
      description: "Next, add its courts.",
    });
    router.push(`/admin/facilities/${facility.id}?tab=courts`);
  }

  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <FacilityForm
        mode="create"
        submitLabel="Create facility"
        submittingLabel="Creating…"
        onSubmit={create}
      />
    </section>
  );
}
