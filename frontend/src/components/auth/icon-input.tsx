import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";

import { Input } from "@/components/ui/input";

/** Pill input with a leading icon, as in design/login and design/sign-up. */
export function IconInput({
  icon: Icon,
  ...props
}: ComponentProps<"input"> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input {...props} className="pl-11" />
    </div>
  );
}
