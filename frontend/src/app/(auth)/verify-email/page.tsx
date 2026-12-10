import type { Metadata } from "next";
import { Suspense } from "react";

import { VerifyEmail } from "@/components/auth/verify-email";
import { LoadingState } from "@/components/states";

export const metadata: Metadata = {
  title: "Verify email",
  robots: { index: false, follow: false },
};

// Linked from the verification email: /verify-email?token=...
// VerifyEmail reads the query string, so it sits in a Suspense boundary and
// the rest of the page (auth layout) still prerenders.
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<LoadingState label="Verifying your email…" />}>
      <VerifyEmail />
    </Suspense>
  );
}
