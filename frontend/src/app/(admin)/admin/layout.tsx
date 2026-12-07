import type { Metadata } from "next";

import { AdminSidebar } from "@/components/layout/admin-sidebar";
import { AdminTopbar } from "@/components/layout/admin-topbar";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | ArenaBook Admin" },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-full flex-1 bg-background">
      <AdminSidebar />
      <div className="flex min-h-full flex-col lg:pl-72">
        <AdminTopbar />
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
