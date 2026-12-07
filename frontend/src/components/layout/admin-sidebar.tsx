import Link from "next/link";
import { LogOut } from "lucide-react";

import { NavLink } from "@/components/layout/nav-link";
import { adminNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Brand block, nav and user card. Shared by the desktop aside and the mobile sheet. */
export function AdminSidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col justify-between gap-6 px-4 py-6">
      <div className="flex flex-col gap-8">
        <div className="px-2">
          <Link
            href="/admin"
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/50"
          >
            <span className="font-display text-3xl leading-none tracking-wide text-white">
              Arena<span className="text-accent">Book</span>
            </span>
          </Link>
          <p className="mt-2 inline-flex rounded-full bg-sidebar-primary px-2.5 py-0.5 text-xs font-bold tracking-[0.08em] text-sidebar-primary-foreground uppercase">
            Facility Admin
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="px-3 text-xs font-bold tracking-[0.08em] text-sidebar-muted-foreground uppercase">
            Management
          </p>
          <nav aria-label="Admin" className="flex flex-col gap-1.5">
            {adminNav.map(({ icon: Icon, ...item }) => (
              <NavLink
                key={item.href}
                href={item.href}
                exact={item.exact}
                onClick={onNavigate}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-sidebar-muted-foreground transition-colors outline-none",
                  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-3 focus-visible:ring-sidebar-ring/50",
                )}
                activeClassName="bg-sidebar-primary text-sidebar-primary-foreground shadow-sm hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent p-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground">
            FA
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              Facility Admin
            </p>
            <p className="truncate text-xs text-sidebar-muted-foreground">
              Signed-in user
            </p>
          </div>
        </div>
        <Link
          href="/login"
          onClick={onNavigate}
          aria-label="Sign out"
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-sidebar-muted-foreground transition-colors hover:bg-sidebar hover:text-white"
        >
          <LogOut className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

/** Fixed dark sidebar from design/facility-operations-overview (lg and up). */
export function AdminSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:block">
      <AdminSidebarContent />
    </aside>
  );
}
