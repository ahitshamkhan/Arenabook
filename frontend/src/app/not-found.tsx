import type { Metadata } from "next";
import Link from "next/link";
import { MapPinOff } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { EmptyState } from "@/components/states";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-16 sm:px-6">
        <EmptyState
          icon={MapPinOff}
          title="Page not found"
          description="The link may be wrong, or the page has moved."
          action={
            <Link href="/" className={buttonVariants()}>
              Go to the homepage
            </Link>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
