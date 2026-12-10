import Image from "next/image";

import type { SportCode } from "@/lib/api/models";
import { sportImage } from "@/lib/sports";
import { cn } from "@/lib/utils";

/** Illustrative sport photo filling its (relative) parent; brand gradient when the sport has none. */
export function SportPhoto({
  sports,
  sizes,
  className,
}: {
  sports: readonly SportCode[];
  sizes: string;
  className?: string;
}) {
  const src = sportImage(sports);
  return src ? (
    // Eager: these sit near the top of their pages, and the app only has three of them.
    <Image src={src} alt="" fill loading="eager" sizes={sizes} className={cn("object-cover", className)} />
  ) : (
    <div
      aria-hidden
      className="absolute inset-0 bg-gradient-to-br from-brand-teal via-surface-dark to-foreground"
    />
  );
}
