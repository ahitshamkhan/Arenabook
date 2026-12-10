import type { Metadata } from "next";
import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { ReviewPlaceholder } from "@/components/booking/review-placeholder";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Review your request" };

// Placeholder until feature 10. Signed-out visitors go to /login?next=<this page>.
export default function ReviewPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<LoadingState label="Loading facility…" />}>
        <RequireAuth>
          <ReviewPlaceholder />
        </RequireAuth>
      </Suspense>
    </div>
  );
}
