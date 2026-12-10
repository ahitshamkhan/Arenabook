import { Info } from "lucide-react";

import { cn } from "@/lib/utils";

/** Shown to admins wherever a player would see a booking button. */
export function AdminBookingNote({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2.5 rounded-xl border border-primary/20 bg-brand-mint/50 px-4 py-3 text-sm text-foreground",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      Admin accounts can&apos;t book courts. Sign in with a player account to request one.
    </p>
  );
}
