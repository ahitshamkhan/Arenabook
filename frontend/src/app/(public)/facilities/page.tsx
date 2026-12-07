import type { Metadata } from "next";
import { Search } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { PlaceholderCard } from "@/components/layout/placeholder-card";

export const metadata: Metadata = { title: "Explore Facilities" };

// Placeholder: the real discovery page (search, filters, results) is feature 7.
export default function FacilitiesPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-4 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Explore Facilities."
        description="Discover verified indoor cricket nets, badminton courts, table tennis clubs and padel courts across Islamabad."
      />
      <PlaceholderCard icon={Search} title="Facility search is on its way">
        Browse, filter and compare venues here once facility discovery is
        live.
      </PlaceholderCard>
    </div>
  );
}
