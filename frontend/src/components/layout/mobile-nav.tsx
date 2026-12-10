"use client";

// Client component: the Sheet keeps open/closed state and highlights the
// current route with usePathname, both of which need the browser.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { MobileAccount } from "@/components/auth/account-controls";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { isActivePath, siteNavFor } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent side="right" className="w-[85vw] max-w-xs gap-0 p-0">
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="font-display text-3xl tracking-wide">
            ArenaBook
          </SheetTitle>
          <SheetDescription>Indoor courts across Islamabad.</SheetDescription>
        </SheetHeader>

        <nav aria-label="Mobile" className="flex flex-col gap-1 p-4">
          {siteNavFor(user).map((item) => {
            const active = isActivePath(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={close}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-4 py-3 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
                  active
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t p-4">
          <MobileAccount onNavigate={close} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
