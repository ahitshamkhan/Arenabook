import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { API_URL } from "@/lib/api/config";

import { HealthCheck } from "./health-check";

export const metadata: Metadata = {
  title: "API Status",
  robots: { index: false, follow: false },
};

// Developer page: not linked from the nav. The check runs in the browser so it
// exercises the real path (CORS, cookies) that the app's own calls will use.
export default function StatusPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pt-10 sm:px-6 lg:px-8">
      <PageHeader
        title="API Status."
        description={
          <>
            Live check of <code className="font-mono text-sm">GET {API_URL}/health</code>.
          </>
        }
      />
      <HealthCheck />
    </div>
  );
}
