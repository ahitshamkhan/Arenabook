import type { Metadata } from "next";

import { RegisterFlow } from "@/components/auth/register-flow";
import { FreshOnReturn } from "@/components/layout/fresh-on-return";

export const metadata: Metadata = { title: "Create account" };

// Converted from frontend/design/sign-up. RegisterFlow (client) renders the
// form, then the "check your email" screen once the account is created.
export default function RegisterPage() {
  return (
    <FreshOnReturn>
      <RegisterFlow />
    </FreshOnReturn>
  );
}
