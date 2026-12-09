"use client";

// Client component: per-court rate inputs with save requests, inline errors
// and dirty tracking.

import { useState, type FormEvent } from "react";
import { CalendarRange, Loader2, Save, Tag } from "lucide-react";
import { toast } from "sonner";

import { SectionTitle, type TabProps } from "@/components/admin/facility-workspace";
import { Pill } from "@/components/admin/status-badge";
import { FieldError, FormNotice, errorId, labelClass, omitKey } from "@/components/forms/form-parts";
import { useUnsavedChanges } from "@/components/forms/unsaved-changes";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court } from "@/lib/api/models";
import { setCourtPricing } from "@/lib/api/services/admin-facilities";
import { fieldErrorsFrom } from "@/lib/api/validation";
import { amountForInput, formatMoney, normalizeAmount, toPaisa } from "@/lib/money";
import type { FieldErrors } from "@/lib/validation/auth";

export const WEEKEND_TOO_LOW = "The weekend rate must be higher than the normal rate.";

/** Client checks on the typed rates (pure, string/integer maths only). */
export function validateRates(normal: string, weekend: string): FieldErrors {
  const errors: FieldErrors = {};
  const n = normalizeAmount(normal);
  const w = normalizeAmount(weekend);
  if (!normal.trim()) errors.normal_rate = "Enter the normal rate.";
  else if (!n || toPaisa(n) === 0) errors.normal_rate = "Enter an amount above 0, e.g. 1500.";
  if (!weekend.trim()) errors.weekend_rate = "Enter the weekend rate.";
  else if (!w || toPaisa(w) === 0) errors.weekend_rate = "Enter an amount above 0, e.g. 1800.";
  if (n && w && !errors.normal_rate && !errors.weekend_rate && toPaisa(w) <= toPaisa(n)) {
    errors.weekend_rate = WEEKEND_TOO_LOW;
  }
  return errors;
}

export function PricingTab({ facility, refresh, goTo }: TabProps) {
  const unpriced = facility.courts.filter((c) => c.is_active && (!c.normal_rate || !c.weekend_rate)).length;
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      <SectionTitle
        title="Court pricing"
        description="Hourly rates in PKR. Players see the total for their session before they request it."
        action={unpriced ? <Pill tone="warn">{unpriced} active {unpriced === 1 ? "court needs" : "courts need"} prices</Pill> : null}
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl bg-brand-mint/40 px-5 py-4 text-sm">
        <CalendarRange className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="font-semibold">Weekend = Saturday 00:00 to Monday 00:00</p>
          <p className="mt-1 text-muted-foreground">
            Islamabad time. A session that crosses into or out of the weekend is charged each rate for the
            time it spends in that period, e.g. Friday 23:30 to 01:00 is 30 minutes at the normal rate and
            one hour at the weekend rate. The weekend rate must be higher than the normal rate.
          </p>
        </div>
      </div>

      {facility.courts.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No courts to price"
          description="Add a court first, then set its rates here."
          action={<Button onClick={() => goTo("courts")}>Go to Courts</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {facility.courts.map((court) => (
            <li key={court.id}>
              <CourtPriceRow key={`${court.id}:${court.normal_rate?.amount}:${court.weekend_rate?.amount}`} court={court} onSaved={refresh} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CourtPriceRow({ court, onSaved }: { court: Court; onSaved: () => void }) {
  const savedNormal = court.normal_rate ? amountForInput(court.normal_rate.amount) : "";
  const savedWeekend = court.weekend_rate ? amountForInput(court.weekend_rate.amount) : "";
  const [normal, setNormal] = useState(savedNormal);
  const [weekend, setWeekend] = useState(savedWeekend);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const same = (typed: string, saved: string) =>
    (normalizeAmount(typed) ?? typed.trim()) === (normalizeAmount(saved) ?? saved);
  const dirty = !same(normal, savedNormal) || !same(weekend, savedWeekend);
  useUnsavedChanges(dirty && !saving);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const clientErrors = validateRates(normal, weekend);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    setSaving(true);
    try {
      await setCourtPricing(court.id, {
        normal_rate: { amount: normalizeAmount(normal)!, currency: "PKR" },
        weekend_rate: { amount: normalizeAmount(weekend)!, currency: "PKR" },
      });
      toast.success(`Prices saved for ${court.name}`);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "WEEKEND_RATE_TOO_LOW") {
        setErrors({ weekend_rate: err.message || WEEKEND_TOO_LOW });
      } else {
        const fields = fieldErrorsFrom(err);
        if (Object.keys(fields).length) setErrors(fields);
        else setFormError(getErrorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  const priced = court.normal_rate && court.weekend_rate;
  const id = `price-${court.id}`;

  return (
    <form
      noValidate
      onSubmit={save}
      className="grid gap-4 rounded-xl border p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] lg:items-start"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold">{court.name}</p>
          {!court.is_active ? <Pill>Inactive</Pill> : null}
          {!priced ? <Pill tone="warn">Not priced</Pill> : null}
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{SPORT_LABELS[court.sport_code]}</p>
        {priced ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Now {formatMoney(court.normal_rate!)} / {formatMoney(court.weekend_rate!)} per hour
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <RateInput
          id={`${id}-normal`}
          label="Normal rate"
          value={normal}
          onChange={(v) => {
            setNormal(v);
            setErrors((e) => omitKey(omitKey(e, "normal_rate"), "weekend_rate"));
          }}
          error={errors.normal_rate}
          disabled={saving}
        />
        <RateInput
          id={`${id}-weekend`}
          label="Weekend rate"
          value={weekend}
          onChange={(v) => {
            setWeekend(v);
            setErrors((e) => omitKey(e, "weekend_rate"));
          }}
          error={errors.weekend_rate}
          disabled={saving}
        />
      </div>

      <div className="flex flex-col gap-2 lg:pt-6">
        <Button type="submit" disabled={!dirty || saving} className="w-full lg:w-auto">
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          {saving ? "Saving…" : "Save prices"}
        </Button>
      </div>

      {formError ? (
        <FormNotice tone="error" className="lg:col-span-3">
          <p>{formError}</p>
        </FormNotice>
      ) : null}
    </form>
  );
}

function RateInput({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-base font-semibold sm:text-sm">
          PKR
        </span>
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="1500"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[`${id}-unit`, error ? errorId(id) : ""].filter(Boolean).join(" ")}
          className="pr-14 pl-16"
        />
        <span
          id={`${id}-unit`}
          className="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 text-xs text-muted-foreground"
        >
          / hr
        </span>
      </div>
      <FieldError id={errorId(id)} message={error} />
    </div>
  );
}
