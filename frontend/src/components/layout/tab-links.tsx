import Link from "next/link";

import { cn } from "@/lib/utils";

type TabLinksProps<T extends string> = {
  label: string;
  tabs: readonly { value: T; label: string }[];
  current: T;
  hrefFor: (tab: T) => string;
};

/** Pill tabs whose state lives in the URL, so each tab is a real link. */
export function TabLinks<T extends string>({ label, tabs, current, hrefFor }: TabLinksProps<T>) {
  return (
    <nav aria-label={label} className="flex w-fit gap-1 rounded-full bg-muted p-1.5">
      {tabs.map((t) => (
        <Link
          key={t.value}
          href={hrefFor(t.value)}
          scroll={false}
          aria-current={t.value === current ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
            t.value === current ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
