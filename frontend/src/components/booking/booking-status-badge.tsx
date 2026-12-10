import { BOOKING_STATUS_LABELS } from "@/lib/api/labels";
import type { BookingStatus } from "@/lib/api/models";
import { cn } from "@/lib/utils";

const TONES: Record<BookingStatus, { pill: string; dot: string }> = {
  PENDING: { pill: "bg-[#fff1e6] text-[#8a4b0f]", dot: "bg-[#d9822b]" },
  CONFIRMED: { pill: "bg-accent text-accent-foreground", dot: "bg-brand-teal" },
  COMPLETED: { pill: "bg-brand-teal text-white", dot: "bg-accent" },
  REJECTED: { pill: "bg-[#ffdad6] text-[#93000a]", dot: "bg-destructive" },
  NO_SHOW: { pill: "bg-[#5c1a1a] text-white", dot: "bg-[#ff8a80]" },
  EXPIRED: { pill: "bg-[#e9e4f5] text-[#4a3b73]", dot: "bg-[#7a68ad]" },
  WITHDRAWN: { pill: "bg-secondary text-muted-foreground", dot: "bg-muted-foreground/60" },
  CANCELLED: { pill: "bg-[#dfe3e1] text-foreground", dot: "bg-foreground/60" },
};

/** Booking status pill, shared by the customer and admin screens. One colour per status. */
export function BookingStatusBadge({ status, className }: { status: BookingStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold tracking-[0.08em] uppercase",
        TONES[status].pill,
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", TONES[status].dot)} />
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}
