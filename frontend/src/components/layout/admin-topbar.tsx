import { AdminMobileNav } from "@/components/layout/admin-mobile-nav";

/** Slim glass top bar from design/facility-operations-overview. */
export function AdminTopbar() {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-background/85 px-4 shadow-[0_1px_8px_rgb(0_0_0/0.04)] backdrop-blur-xl sm:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <AdminMobileNav />
        <span className="font-display text-2xl leading-none tracking-wide lg:hidden">
          ArenaBook
        </span>
        <p className="hidden items-center gap-2 text-sm text-muted-foreground lg:flex">
          <span className="text-xs font-bold tracking-[0.08em] uppercase">
            Facility Ops
          </span>
        </p>
      </div>

      <span
        role="img"
        aria-label="Signed-in account"
        className="flex size-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
      >
        FA
      </span>
    </header>
  );
}
