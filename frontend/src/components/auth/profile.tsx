"use client";

// Client component: shows the signed-in user and edits it through AuthProvider.

import { useState, type FormEvent } from "react";
import { Save, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

import { initials } from "@/components/auth/account-controls";
import { useAuth } from "@/components/auth/auth-provider";
import { IconInput } from "@/components/auth/icon-input";
import { PHONE_HINT, PhoneInput } from "@/components/auth/phone-input";
import { Field, FormNotice, SubmitButton, describedBy, omitKey } from "@/components/forms/form-parts";
import { getErrorMessage } from "@/lib/api/errors";
import type { User } from "@/lib/api/models";
import { fieldErrorsFrom } from "@/lib/api/validation";
import { formatLocalDate, toLocalParts } from "@/lib/time";
import { normalizePkMobile, validateProfile, type FieldErrors } from "@/lib/validation/auth";

const ROLE_LABELS: Record<User["role"], string> = { USER: "Player", ADMIN: "Facility administrator" };

export function Profile() {
  const { user } = useAuth();
  if (!user) return null; // The (user) layout guard renders this only when signed in.
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section aria-label="Account" className="rounded-3xl bg-surface-dark p-6 text-white shadow-lg sm:p-8">
        <span
          aria-hidden
          className="flex size-16 items-center justify-center rounded-full bg-accent font-display text-3xl text-accent-foreground"
        >
          {initials(user)}
        </span>
        <p className="mt-4 font-display text-4xl leading-none tracking-wide break-words uppercase">{user.full_name}</p>
        <dl className="mt-6 flex flex-col gap-4 text-sm">
          <Fact label="Email" value={user.email} />
          <Fact label="Account type" value={ROLE_LABELS[user.role]} />
          <Fact
            label="Member since"
            value={formatLocalDate(toLocalParts(user.created_at).date, { day: "numeric", month: "long", year: "numeric" })}
          />
        </dl>
      </section>
      <ProfileForm user={user} />
    </div>
  );
}

const national = (phone: string) => phone.replace(/^\+92/, "");

function ProfileForm({ user }: { user: User }) {
  const { updateProfile } = useAuth();
  const [values, setValues] = useState({ full_name: user.full_name, phone: national(user.phone) });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty =
    values.full_name.trim() !== user.full_name || (normalizePkMobile(values.phone) ?? values.phone) !== user.phone;

  function set(field: "full_name" | "phone", value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => omitKey(e, field));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const clientErrors = validateProfile(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    setSaving(true);
    try {
      const updated = await updateProfile({
        full_name: values.full_name.trim(),
        phone: normalizePkMobile(values.phone)!,
      });
      setValues({ full_name: updated.full_name, phone: national(updated.phone) });
      toast.success("Profile saved");
    } catch (err) {
      const fields = fieldErrorsFrom(err);
      if (Object.keys(fields).length) setErrors(fields);
      else setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="edit-heading" className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
      <h2 id="edit-heading" className="font-display text-3xl leading-none tracking-wide uppercase">
        Edit your details
      </h2>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Facilities see your name and phone number on your booking requests.
      </p>
      <form noValidate onSubmit={submit} className="max-w-lg space-y-5">
        <Field id="profile-name" label="Full name" error={errors.full_name}>
          <IconInput
            icon={UserIcon}
            id="profile-name"
            autoComplete="name"
            value={values.full_name}
            onChange={(e) => set("full_name", e.target.value)}
            required
            {...describedBy("profile-name", errors.full_name)}
          />
        </Field>
        <Field id="profile-phone" label="Phone number" error={errors.phone} hintId="profile-phone-hint" hint={PHONE_HINT}>
          <PhoneInput
            id="profile-phone"
            value={values.phone}
            onChange={(e) => set("phone", e.target.value)}
            required
            {...describedBy("profile-phone", errors.phone, "profile-phone-hint")}
          />
        </Field>
        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
          </FormNotice>
        ) : null}
        <SubmitButton
          submitting={saving}
          disabled={!dirty}
          submittingLabel="Saving…"
          className="mt-0 sm:w-auto"
        >
          <Save aria-hidden />
          Save changes
        </SubmitButton>
      </form>
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold tracking-[0.08em] text-sidebar-muted-foreground uppercase">{label}</dt>
      <dd className="font-semibold break-words">{value}</dd>
    </div>
  );
}
