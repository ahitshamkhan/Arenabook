"use client";

// Client component: dialog with controlled form state, GET /sports, and
// POST/PATCH court requests.

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Save } from "lucide-react";

import { Field, FormNotice, SubmitButton, describedBy, omitKey } from "@/components/forms/form-parts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/api/errors";
import type { Court, CourtInput, SportCode } from "@/lib/api/models";
import { addCourt, updateCourt } from "@/lib/api/services/admin-facilities";
import { listSports } from "@/lib/api/services/facilities";
import { fieldErrorsFrom } from "@/lib/api/validation";
import { useResource } from "@/lib/hooks/use-resource";
import type { FieldErrors } from "@/lib/validation/auth";

type CourtDialogProps = {
  facilityId: string;
  /** Court to edit; omit to add a new one. */
  court?: Court;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (court: Court, created: boolean) => void;
};

const DISCARD = "Discard your changes to this court?";

export function CourtDialog(props: CourtDialogProps) {
  const { onOpenChange } = props;
  const dirty = useRef(false);

  // Escape, outside click, the X and Cancel all pass through here.
  const change = useCallback(
    (open: boolean) => {
      if (!open && dirty.current && !window.confirm(DISCARD)) return;
      dirty.current = false;
      onOpenChange(open);
    },
    [onOpenChange],
  );
  const onDirtyChange = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const closeAfterSave = useCallback(() => {
    dirty.current = false;
    onOpenChange(false);
  }, [onOpenChange]);

  // Remount the form for each open/court so it starts from fresh values.
  return (
    <Dialog open={props.open} onOpenChange={change}>
      {props.open ? (
        <CourtDialogBody
          key={props.court?.id ?? "new"}
          {...props}
          requestClose={() => change(false)}
          closeAfterSave={closeAfterSave}
          onDirtyChange={onDirtyChange}
        />
      ) : null}
    </Dialog>
  );
}

type BodyProps = CourtDialogProps & {
  requestClose: () => void;
  closeAfterSave: () => void;
  onDirtyChange: (dirty: boolean) => void;
};

function CourtDialogBody({
  facilityId,
  court,
  onSaved,
  requestClose,
  closeAfterSave,
  onDirtyChange,
}: BodyProps) {
  const initial: CourtInput = {
    name: court?.name ?? "",
    sport_code: court?.sport_code ?? ("" as SportCode),
    is_active: court?.is_active ?? true,
  };
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const sports = useResource(listSports, "sports");

  const dirty =
    values.name !== initial.name ||
    values.sport_code !== initial.sport_code ||
    values.is_active !== initial.is_active;

  useEffect(() => {
    onDirtyChange(dirty && !submitting);
  }, [dirty, submitting, onDirtyChange]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const next: FieldErrors = {};
    if (!values.name.trim()) next.name = "Give the court a name, e.g. Court 1.";
    if (!values.sport_code) next.sport_code = "Choose a sport.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const body = { ...values, name: values.name.trim() };
      const saved = court ? await updateCourt(court.id, body) : await addCourt(facilityId, body);
      onSaved(saved, !court);
      closeAfterSave();
    } catch (err) {
      const fields = fieldErrorsFrom(err);
      if (Object.keys(fields).length) setErrors(fields);
      else setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  const sportItems =
    sports.state.status === "success"
      ? sports.state.data.map((s) => ({ value: s.code, label: s.name }))
      : [];

  return (
    <DialogContent className="gap-6 rounded-2xl p-6 sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
          {court ? "Edit court" : "Add court"}
        </DialogTitle>
        <DialogDescription>
          {court
            ? "Rename the court, change its sport or take it offline."
            : "Each court is booked separately. Set its prices on the Pricing tab."}
        </DialogDescription>
      </DialogHeader>

      <form id="court-form" noValidate onSubmit={submit} className="space-y-5">
        <Field id="court-name" label="Court name" error={errors.name}>
          <Input
            id="court-name"
            value={values.name}
            onChange={(e) => {
              setValues((v) => ({ ...v, name: e.target.value }));
              setErrors((e) => omitKey(e, "name"));
            }}
            placeholder="e.g. Badminton Court 1"
            autoFocus
            {...describedBy("court-name", errors.name)}
          />
        </Field>

        <Field id="court-sport" label="Sport" error={errors.sport_code}>
          {sports.state.status === "error" ? (
            <p className="flex items-center gap-2 text-sm text-destructive">
              {getErrorMessage(sports.state.error)}
              <Button type="button" variant="link" size="sm" onClick={sports.reload}>
                Retry
              </Button>
            </p>
          ) : (
            <Select
              items={sportItems}
              value={values.sport_code || null}
              onValueChange={(value) => {
                setValues((v) => ({ ...v, sport_code: value as SportCode }));
                setErrors((e) => omitKey(e, "sport_code"));
              }}
              disabled={sports.state.status !== "success"}
            >
              <SelectTrigger id="court-sport" {...describedBy("court-sport", errors.sport_code)}>
                <SelectValue placeholder={sports.state.status === "loading" ? "Loading sports…" : "Choose a sport"} />
              </SelectTrigger>
              <SelectContent>
                {sportItems.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>

        <label className="flex items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3">
          <span>
            <span className="block text-sm font-semibold">Active</span>
            <span className="block text-xs text-muted-foreground">
              Inactive courts are hidden from players and can&apos;t be booked.
            </span>
          </span>
          <Switch
            checked={values.is_active}
            onCheckedChange={(checked) => setValues((v) => ({ ...v, is_active: checked }))}
          />
        </label>

        {formError ? (
          <FormNotice tone="error">
            <p>{formError}</p>
          </FormNotice>
        ) : null}
      </form>

      <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6">
        <Button type="button" variant="outline" onClick={requestClose}>
          Cancel
        </Button>
        <SubmitButton
          form="court-form"
          submitting={submitting}
          submittingLabel="Saving…"
          className="mt-0 w-full sm:w-auto"
        >
          <Save aria-hidden />
          {court ? "Save court" : "Add court"}
        </SubmitButton>
      </DialogFooter>
    </DialogContent>
  );
}
