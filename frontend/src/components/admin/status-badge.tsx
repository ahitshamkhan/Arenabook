import { FACILITY_STATUS_LABELS } from "@/lib/api/labels";
import type { FacilityStatus } from "@/lib/api/models";
import { cn } from "@/lib/utils";

const TONES: Record<FacilityStatus, string> = {
  PUBLISHED: "bg-accent/60 text-accent-foreground",
  DRAFT: "bg-secondary text-muted-foreground",
  UNPUBLISHED: "bg-[#fff1e6] text-[#8a4b0f]",
};

const DOTS: Record<FacilityStatus, string> = {
  PUBLISHED: "bg-brand-emerald",
  DRAFT: "bg-muted-foreground/60",
  UNPUBLISHED: "bg-[#d9822b]",
};

/** Stitch status pill: uppercase, tracked, with a dot. */
export function FacilityStatusBadge({
  status,
  className,
}: {
  status: FacilityStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold tracking-[0.08em] uppercase",
        TONES[status],
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", DOTS[status])} />
      {FACILITY_STATUS_LABELS[status]}
    </span>
  );
}

/** Neutral pill for small facts ("Custom schedule", "Not priced"). */
export function Pill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "mint" | "warn" | "danger";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold",
        tone === "neutral" && "bg-secondary text-muted-foreground",
        tone === "mint" && "bg-accent/50 text-accent-foreground",
        tone === "warn" && "bg-[#fff1e6] text-[#8a4b0f]",
        tone === "danger" && "bg-destructive/10 text-destructive",
        className,
      )}
    >
      {children}
    </span>
  );
}
