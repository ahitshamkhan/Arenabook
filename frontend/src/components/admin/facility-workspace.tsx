"use client";

// Client component: reads the facility id (useParams) and ?tab= (useSearchParams),
// loads the facility from the session-scoped API, and switches tabs.

import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect } from "react";
import { ArrowLeft, Building2, CalendarClock, LayoutGrid, Rocket, Tag } from "lucide-react";
import { toast } from "sonner";

import { CourtsTab } from "@/components/admin/courts-tab";
import { FacilityForm, toFacilityInput } from "@/components/admin/facility-form";
import { HoursTab } from "@/components/admin/hours-tab";
import { PricingTab } from "@/components/admin/pricing-tab";
import { PublishTab } from "@/components/admin/publish-tab";
import { FacilityStatusBadge } from "@/components/admin/status-badge";
import { useConfirmDiscard } from "@/components/forms/unsaved-changes";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { isFacilityTab, type FacilityTab } from "@/lib/api/labels";
import type { Facility, FacilityInput } from "@/lib/api/models";
import { getMyFacility, updateFacility } from "@/lib/api/services/admin-facilities";
import { useResource } from "@/lib/hooks/use-resource";

const TABS: { value: FacilityTab; label: string; icon: typeof Building2 }[] = [
  { value: "details", label: "Details", icon: Building2 },
  { value: "courts", label: "Courts", icon: LayoutGrid },
  { value: "hours", label: "Hours", icon: CalendarClock },
  { value: "pricing", label: "Pricing", icon: Tag },
  { value: "publish", label: "Publish", icon: Rocket },
];

/** What every tab gets: the facility, plus ways to update it after a save. */
export type TabProps = {
  facility: Facility;
  /** Replace the facility with a fresh copy from a save response. */
  onChange: (facility: Facility) => void;
  /** Re-fetch quietly (after court/pricing changes that alter derived fields). */
  refresh: () => void;
  goTo: (tab: FacilityTab) => void;
};

export function FacilityWorkspace() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const confirmDiscard = useConfirmDiscard();
  const tabParam = searchParams.get("tab");
  const tab: FacilityTab = isFacilityTab(tabParam) ? tabParam : "details";

  const { state, reload, refresh, setData } = useResource(() => getMyFacility(id), id);
  const loaded = state.status === "success";

  // On narrow screens the tab strip scrolls: keep the active tab in view.
  useEffect(() => {
    if (!loaded) return;
    document
      .querySelector('[data-slot="tabs-trigger"][data-active]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab, loaded]);

  const goTo = useCallback(
    (next: FacilityTab) => {
      if (next === tab || !confirmDiscard()) return;
      router.replace(`${pathname}?tab=${next}`, { scroll: false });
    },
    [tab, confirmDiscard, router, pathname],
  );

  if (state.status === "loading") {
    return <LoadingState label="Loading facility…" />;
  }

  if (state.status === "error") {
    const err = state.error;
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
      return (
        <EmptyState
          icon={Building2}
          title={err.status === 404 ? "Facility not found" : "Not your facility"}
          description={getErrorMessage(err)}
          action={
            <Link href="/admin/facilities" className={buttonVariants()}>
              Back to facilities
            </Link>
          }
        />
      );
    }
    return <ErrorState title="Couldn't load this facility" message={getErrorMessage(err)} onRetry={reload} />;
  }

  const facility = state.data;
  const props: TabProps = { facility, onChange: setData, refresh, goTo };

  async function saveDetails(values: Partial<FacilityInput>) {
    const updated = await updateFacility(facility.id, values);
    setData(updated);
    toast.success("Details saved");
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Link
          href="/admin/facilities"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All facilities
        </Link>
        <PageHeader
          eyebrow={
            <>
              <FacilityStatusBadge status={facility.status} />
              <span className="text-muted-foreground">
                {[facility.area, facility.city].filter(Boolean).join(", ")}
              </span>
            </>
          }
          title={facility.name}
        />
      </div>

      <Tabs value={tab} onValueChange={(value) => goTo(value as FacilityTab)} className="gap-6">
        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <TabsList
            aria-label="Facility setup"
            className="h-auto gap-1 rounded-full bg-muted p-1.5 group-data-horizontal/tabs:h-auto"
          >
            {TABS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="h-9 flex-none rounded-full px-4 text-sm font-semibold data-active:bg-card data-active:text-foreground data-active:shadow-sm"
              >
                <Icon aria-hidden />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="details">
          <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
            <SectionTitle
              title="Facility details"
              description="Shown on the public facility page once published."
            />
            <FacilityForm
              key={facility.id}
              mode="edit"
              initial={toFacilityInput(facility)}
              submitLabel="Save details"
              submittingLabel="Saving…"
              onSubmit={saveDetails}
            />
          </section>
        </TabsContent>
        <TabsContent value="courts">
          <CourtsTab {...props} />
        </TabsContent>
        <TabsContent value="hours">
          <HoursTab {...props} />
        </TabsContent>
        <TabsContent value="pricing">
          <PricingTab {...props} />
        </TabsContent>
        <TabsContent value="publish">
          <PublishTab {...props} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Heading inside a tab card. */
export function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h2 className="font-display text-3xl leading-none tracking-wide uppercase">{title}</h2>
        {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}
