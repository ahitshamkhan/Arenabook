import type { Metadata } from "next";

import { Profile } from "@/components/auth/profile";
import { FreshOnReturn } from "@/components/layout/fresh-on-return";
import { Muted, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Profile" };

// Renders only once the browser knows who is signed in (RequireAuth), so the
// dev-time instant-navigation check doesn't apply.
export const instant = false;

// UC-PRF-001/002. Open to players and admins.
export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8 pb-16">
      <PageHeader
        title={
          <>
            <Muted>Your</Muted> profile
          </>
        }
        description="Your account details, and how facilities can reach you."
      />
      <FreshOnReturn>
        <Profile />
      </FreshOnReturn>
    </div>
  );
}
