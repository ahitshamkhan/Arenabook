import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type PageHeaderProps = {
  /** String, or nodes for the two-tone style: <Muted>Facility</Muted> Courts. */
  title: ReactNode;
  /** Small uppercase line above the title. */
  eyebrow?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
};

/** Bebas display title with optional description and right-aligned action. */
export function PageHeader({
  title,
  eyebrow,
  description,
  action,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-4 md:flex-row md:items-end",
        className,
      )}
    >
      <div className="max-w-2xl min-w-0">
        {eyebrow ? (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold tracking-[0.08em] text-primary uppercase">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="font-display text-5xl leading-none tracking-wide break-words uppercase sm:text-6xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-3">{action}</div> : null}
    </div>
  );
}

/** Grey first word(s) of a two-tone Bebas title. */
export function Muted({ children }: { children: ReactNode }) {
  return <span className="text-muted-foreground/60">{children}</span>;
}
