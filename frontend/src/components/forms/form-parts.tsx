import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const labelClass =
  "text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase";

/** name of the input that fired a bubbled change event ("" for anything else). */
export function fieldName(target: EventTarget): string {
  return target instanceof HTMLInputElement ? target.name : "";
}

/** Copy of a field-error map without one key. */
export function omitKey<T extends Record<string, unknown>>(obj: T, key: string): T {
  if (!(key in obj)) return obj;
  const next = { ...obj };
  delete next[key];
  return next;
}

/** Id of the error text for a field, for aria-describedby. */
export const errorId = (id: string) => `${id}-error`;

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: React.ReactNode;
  hintId?: string;
  /** Rendered after the error, e.g. a list of unmet password requirements. */
  footer?: React.ReactNode;
  children: React.ReactNode;
};

/** Label, control, then hint and error text (both at least 12px). */
export function Field({ id, label, error, hint, hintId, footer, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={labelClass}>
        {label}
      </Label>
      {children}
      {hint ? (
        <div id={hintId} className="px-1 text-xs text-muted-foreground">
          {hint}
        </div>
      ) : null}
      <FieldError id={errorId(id)} message={error} />
      {footer}
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 px-1 text-xs font-medium text-destructive">
      <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

/** aria props tying an input to its hint and error text. */
export function describedBy(id: string, error?: string, hintId?: string) {
  const ids = [hintId, error ? errorId(id) : undefined].filter(Boolean).join(" ");
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": ids || undefined,
  } as const;
}

type NoticeProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
  className?: string;
};

/** Form-level message: API errors that don't belong to one field, or confirmations. */
export function FormNotice({ tone, children, className }: NoticeProps) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        tone === "error" && "border-destructive/20 bg-destructive/5 text-destructive",
        tone === "success" && "border-brand-emerald/30 bg-brand-mint/50 text-foreground",
        tone === "info" && "border-border bg-muted text-foreground",
        className,
      )}
    >
      <Icon
        className={cn("mt-0.5 size-4 shrink-0", tone === "success" && "text-brand-emerald")}
        aria-hidden
      />
      <div className="min-w-0 flex-1 space-y-2">{children}</div>
    </div>
  );
}

type SubmitProps = {
  submitting: boolean;
  disabled?: boolean;
  /** id of the form, when the button sits outside it (dialog footers). */
  form?: string;
  submittingLabel: string;
  children: React.ReactNode;
  className?: string;
};

/** Full-width pill submit; disabled with a spinner while the request runs. */
export function SubmitButton({ submitting, disabled, form, submittingLabel, children, className }: SubmitProps) {
  return (
    <Button
      type="submit"
      form={form}
      size="lg"
      disabled={submitting || disabled}
      aria-busy={submitting || undefined}
      className={cn("group mt-2 w-full", className)}
    >
      {submitting ? (
        <>
          <Loader2 className="animate-spin" aria-hidden />
          {submittingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
