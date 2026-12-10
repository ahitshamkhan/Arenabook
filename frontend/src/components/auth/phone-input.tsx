import type { ComponentProps } from "react";

import { Input } from "@/components/ui/input";

export const PHONE_HINT = "Pakistani mobile number, without the leading 0.";

/** Mobile number input with a fixed +92 prefix. The value is the part after it. */
export function PhoneInput(props: Omit<ComponentProps<"input">, "type" | "className">) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-5 flex -translate-y-1/2 items-center gap-2 text-base font-semibold sm:text-sm">
        +92
        <span aria-hidden className="h-4 w-px bg-border" />
      </span>
      <Input
        {...props}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="300 1234567"
        className="pl-16"
      />
    </div>
  );
}
