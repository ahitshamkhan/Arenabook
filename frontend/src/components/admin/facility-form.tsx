"use client";

// Client component: controlled form state, dirty tracking for the
// unsaved-changes warning, submit handling and API errors.

import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";

import {
  Field,
  FormNotice,
  SubmitButton,
  describedBy,
} from "@/components/forms/form-parts";
import { useUnsavedChanges } from "@/components/forms/unsaved-changes";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/errors";
import type { Facility, FacilityInput } from "@/lib/api/models";
import { fieldErrorsFrom } from "@/lib/api/validation";
import type { FieldErrors } from "@/lib/validation/auth";

const EMPTY: FacilityInput = {
  name: "",
  description: "",
  address: "",
  area: "",
  city: "Islamabad",
  phone: "",
};

const FIELDS = ["name", "description", "address", "area", "city", "phone"] as const;

export function toFacilityInput(f: Facility): FacilityInput {
  return {
    name: f.name,
    description: f.description,
    address: f.address,
    area: f.area,
    city: f.city,
    phone: f.phone,
  };
}

/** Trims every field and strips spaces/dashes from the phone. Pure. */
export function cleanFacilityInput(v: FacilityInput): FacilityInput {
  return {
    name: v.name.trim(),
    description: v.description.trim(),
    address: v.address.trim(),
    area: v.area.trim(),
    city: v.city.trim(),
    phone: v.phone.replace(/[\s()-]/g, ""),
  };
}

/** Client-side checks (UX only; the API re-validates). Pure. */
export function validateFacility(v: FacilityInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!v.name.trim()) errors.name = "Give the facility a name.";
  else if (v.name.trim().length > 120) errors.name = "Keep the name under 120 characters.";
  if (!v.city.trim()) errors.city = "Enter the city.";
  const phone = v.phone.replace(/[\s()-]/g, "");
  if (phone && !/^\+?\d{7,15}$/.test(phone)) {
    errors.phone = "Use digits only, e.g. +92 51 2345678.";
  }
  return errors;
}

type FacilityFormProps = {
  initial?: FacilityInput;
  submitLabel: string;
  submittingLabel: string;
  /** Receives only the fields that changed when editing, or all of them when creating. */
  onSubmit: (values: Partial<FacilityInput>) => Promise<void>;
  mode: "create" | "edit";
};

export function FacilityForm({
  initial = EMPTY,
  submitLabel,
  submittingLabel,
  onSubmit,
  mode,
}: FacilityFormProps) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dirty = FIELDS.some((f) => values[f] !== saved[f]);
  useUnsavedChanges(dirty && !submitting);

  function set(field: keyof FacilityInput, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const clientErrors = validateFacility(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    const clean = cleanFacilityInput(values);
    const payload =
      mode === "create"
        ? clean
        : Object.fromEntries(FIELDS.filter((f) => clean[f] !== saved[f]).map((f) => [f, clean[f]]));
    setSubmitting(true);
    try {
      await onSubmit(payload);
      setSaved(clean);
      setValues(clean);
    } catch (err) {
      const fields = fieldErrorsFrom(err);
      if (Object.keys(fields).length) setErrors(fields);
      else setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const input = (field: keyof FacilityInput) => ({
    id: `facility-${field}`,
    name: field,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(field, e.target.value),
    ...describedBy(`facility-${field}`, errors[field]),
  });

  return (
    <form noValidate onSubmit={submit} className="grid gap-5 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field id="facility-name" label="Facility name" error={errors.name}>
          <Input {...input("name")} placeholder="e.g. SmashZone Sports Complex" autoComplete="organization" required />
        </Field>
      </div>

      <div className="md:col-span-2">
        <Field
          id="facility-description"
          label="Description"
          error={errors.description}
          hintId="facility-description-hint"
          hint="Surfaces, lighting, amenities. Shown on the public facility page."
        >
          <Textarea {...input("description")} rows={4} placeholder="What makes this venue great to play at?" />
        </Field>
      </div>

      <div className="md:col-span-2">
        <Field id="facility-address" label="Street address" error={errors.address}>
          <Input {...input("address")} placeholder="Plot 14, Main Double Road, F-10 Markaz" autoComplete="street-address" />
        </Field>
      </div>

      <Field id="facility-area" label="Area / sector" error={errors.area}>
        <Input {...input("area")} placeholder="e.g. F-10" />
      </Field>

      <Field id="facility-city" label="City" error={errors.city}>
        <Input {...input("city")} autoComplete="address-level2" required />
      </Field>

      <Field
        id="facility-phone"
        label="Contact phone"
        error={errors.phone}
        hintId="facility-phone-hint"
        hint="Players call this number about their booking."
      >
        <Input {...input("phone")} type="tel" inputMode="tel" placeholder="+92 51 2345678" autoComplete="tel" />
      </Field>

      <div className="flex flex-col gap-3 md:col-span-2">
        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
          </FormNotice>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton
            submitting={submitting}
            disabled={mode === "edit" && !dirty}
            submittingLabel={submittingLabel}
            className="mt-0 w-full sm:w-auto"
          >
            <Save aria-hidden />
            {submitLabel}
          </SubmitButton>
          {mode === "edit" ? (
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {dirty ? "You have unsaved changes." : "All changes saved."}
            </p>
          ) : null}
        </div>
      </div>
    </form>
  );
}
