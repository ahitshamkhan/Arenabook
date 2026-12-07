"use client";

// Client component: reading the current URL (usePathname) is only possible in
// the browser. Kept tiny so the header and sidebar around it stay server-rendered.

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { isActivePath } from "@/lib/navigation";

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  exact?: boolean;
  activeClassName?: string;
};

export function NavLink({
  href,
  exact,
  className,
  activeClassName,
  ...props
}: NavLinkProps) {
  const pathname = usePathname();
  const active = isActivePath(pathname, { href, exact, label: "" });

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && activeClassName)}
      {...props}
    />
  );
}
