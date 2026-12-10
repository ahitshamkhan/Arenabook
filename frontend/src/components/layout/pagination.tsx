import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  /** Items on this page. */
  shown: number;
  hrefFor: (page: number) => string;
};

/** "Showing 1 to 9 of 12" with Previous / Next links. Hidden when everything fits on one page. */
export function Pagination({ page, pageSize, total, shown, hrefFor }: PaginationProps) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const first = (page - 1) * pageSize + 1;
  const step = (target: number, label: ReactNode) =>
    target < 1 || target > pages ? (
      <span aria-disabled className={cn(buttonVariants({ variant: "ghost" }), "h-11 opacity-40")}>
        {label}
      </span>
    ) : (
      <Link href={hrefFor(target)} className={cn(buttonVariants({ variant: "ghost" }), "h-11")}>
        {label}
      </Link>
    );
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col items-center justify-between gap-3 rounded-3xl border bg-card px-6 py-3 text-sm sm:flex-row sm:rounded-full"
    >
      <p className="text-muted-foreground">
        Showing{" "}
        <span className="font-semibold text-foreground">
          {first} to {first + shown - 1}
        </span>{" "}
        of {total}
      </p>
      <div className="flex items-center gap-1">
        {step(page - 1, <><ArrowLeft aria-hidden /> Previous</>)}
        <span aria-current="page" className="px-2 font-semibold">
          {page} / {pages}
        </span>
        {step(page + 1, <>Next <ArrowRight aria-hidden /></>)}
      </div>
    </nav>
  );
}
