import type { Metadata } from "next";
import { Suspense } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { ReviewRequest } from "@/components/booking/review-request";
import { FreshOnReturn } from "@/components/layout/fresh-on-return";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = { title: "Review your request" };

// UC-BKG-001, from design/review-and-request-booking. Signed-out visitors go to /login?next=<this page>;
// admins can't book, so they see a note instead.
export default function ReviewPage() {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<LoadingState label="Loading facility…" />}>
        <RequireAuth role="USER">
          <FreshOnReturn>
            <ReviewRequest />
          </FreshOnReturn>
        </RequireAuth>
      </Suspense>
    </div>
  );
}
