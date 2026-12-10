import type { Metadata } from "next";
import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { UnsavedChangesProvider } from "@/components/forms/unsaved-changes";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { AdminTopbar } from "@/components/layout/admin-topbar";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | ArenaBook Admin" },
};

// ADMIN only. The whole shell (sidebar included) waits for the role check,
// so a USER sees only the "You don't have access" page.
// Suspense: on dynamic routes (/admin/facilities/[id]) usePathname in the
// guard and nav suspends during prerendering, so the shell needs a boundary.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <RequireAuth role="ADMIN" frame="screen">
        <UnsavedChangesProvider>
          <div className="min-h-full flex-1 bg-background">
            <AdminSidebar />
            <div className="flex min-h-full flex-col lg:pl-72">
              <AdminTopbar />
              <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-8">
                {children}
              </main>
            </div>
          </div>
        </UnsavedChangesProvider>
      </RequireAuth>
    </Suspense>
  );
}

function AdminShellFallback() {
  return (
    <div className="flex min-h-svh flex-1 items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <LoadingState label="Checking your account…" />
      </div>
    </div>
  );
}
