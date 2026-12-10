import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LoadingState } from "@/components/states";

// Customers use the same top header as the public site, not a sidebar.
// Every page here needs a signed-in user; others go to /login?next=<path>.
export default function UserLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-10 sm:px-6 lg:px-8">
        {/* usePathname in the guard suspends while prerendering /bookings/[id]. */}
        <Suspense fallback={<LoadingState label="Checking your account…" />}>
          <RequireAuth>{children}</RequireAuth>
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
