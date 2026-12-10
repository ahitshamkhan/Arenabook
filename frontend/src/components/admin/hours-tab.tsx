"use client";

// Client component: editable weekly hours with save requests, dirty tracking
// and per-court schedule loading.

import { useState } from "react";
import { CalendarClock, ChevronDown, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { SectionTitle, type TabProps } from "@/components/admin/facility-workspace";
import { Pill } from "@/components/admin/status-badge";
import { WeekHoursEditor } from "@/components/admin/week-hours-editor";
import { FormNotice } from "@/components/forms/form-parts";
import { useUnsavedChanges } from "@/components/forms/unsaved-changes";
import { EmptyState, ErrorState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ApiError, getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { Court, HoursDay } from "@/lib/api/models";
import {
  getCourtSchedule,
  setCourtSchedule,
  setFacilityHours,
} from "@/lib/api/services/admin-facilities";
import { useResource } from "@/lib/hooks/use-resource";
import {
  dayErrorsFrom,
  describeDay,
  normalizeWeek,
  toHoursPayload,
  validateWeekClient,
  weekEquals,
  type DayErrors,
} from "@/lib/hours";
import { cn } from "@/lib/utils";

export function HoursTab({ facility, onChange, goTo }: TabProps) {
  const [week, setWeek] = useState(() => normalizeWeek(facility.hours));
  const [errors, setErrors] = useState<DayErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const dirty = !weekEquals(week, facility.hours);
  useUnsavedChanges(dirty && !saving);

  async function save() {
    setFormError("");
    const clientErrors = validateWeekClient(week);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    setSaving(true);
    try {
      const updated = await setFacilityHours(facility.id, toHoursPayload(week));
      onChange(updated);
      setWeek(normalizeWeek(updated.hours));
      toast.success("Opening hours saved");
    } catch (err) {
      const dayErrors = dayErrorsFrom(err);
      setErrors(dayErrors);
      if (!Object.keys(dayErrors).length) setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <SectionTitle
          title="Facility hours"
          description="When the venue is open, in Islamabad time. A closing time earlier than the opening time means the day runs past midnight."
        />
        <WeekHoursEditor idPrefix="facility" value={week} onChange={setWeek} errors={errors} disabled={saving} />
        {formError ? (
          <FormNotice tone="error" className="mt-4">
            <p>{formError}</p>
          </FormNotice>
        ) : null}
        <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setWeek(normalizeWeek(facility.hours))} label="Save hours" />
      </section>

      <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <SectionTitle
          title="Court schedules"
          description="Courts follow the facility hours unless you give them a custom schedule. A custom schedule must fall inside the facility hours."
        />
        {facility.courts.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No courts yet"
            description="Add courts first, then give any of them its own schedule."
            action={<Button onClick={() => goTo("courts")}>Go to Courts</Button>}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {facility.courts.map((court) => (
              <li key={court.id}>
                <CourtScheduleRow
                  court={court}
                  facilityHours={facility.hours}
                  // Re-check custom vs facility hours after the facility hours change.
                  key={`${court.id}:${JSON.stringify(facility.hours)}`}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SaveBar({
  dirty,
  saving,
  onSave,
  onReset,
  label,
}: {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  label: string;
}) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {dirty ? "You have unsaved changes." : "All changes saved."}
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {dirty ? (
          <Button type="button" variant="outline" onClick={onReset} disabled={saving}>
            Discard changes
          </Button>
        ) : null}
        <Button type="button" onClick={onSave} disabled={!dirty || saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          {saving ? "Saving…" : label}
        </Button>
      </div>
    </div>
  );
}

function CourtScheduleRow({ court, facilityHours }: { court: Court; facilityHours: HoursDay[] }) {
  const { state, reload, setData } = useResource(() => getCourtSchedule(court.id), court.id);

  return (
    <div className="rounded-xl border">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{court.name}</p>
          <p className="text-xs text-muted-foreground">
            {SPORT_LABELS[court.sport_code]}
            {court.is_active ? "" : " · Inactive"}
          </p>
        </div>
        {state.status === "loading" ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label="Loading schedule" />
        ) : null}
      </div>
      {state.status === "loading" ? (
        <div className="px-4 pb-4">
          <LoadingState variant="skeleton" lines={2} label="Loading schedule…" className="border-0 p-0" />
        </div>
      ) : state.status === "error" ? (
        <div className="px-4 pb-4">
          <ErrorState
            title="Couldn't load this schedule"
            message={getErrorMessage(state.error)}
            onRetry={reload}
            className="py-8"
          />
        </div>
      ) : (
        <CourtScheduleEditor
          court={court}
          facilityHours={facilityHours}
          saved={state.data.hours}
          onSaved={(hours) => setData({ court_id: court.id, hours })}
        />
      )}
    </div>
  );
}

function CourtScheduleEditor({
  court,
  facilityHours,
  saved,
  onSaved,
}: {
  court: Court;
  facilityHours: HoursDay[];
  saved: HoursDay[];
  onSaved: (hours: HoursDay[]) => void;
}) {
  // The contract has no "has custom schedule" flag: a schedule that differs
  // from the facility hours is treated as custom.
  const savedIsCustom = !weekEquals(saved, facilityHours);
  const [custom, setCustom] = useState(savedIsCustom);
  const [open, setOpen] = useState(false);
  const [week, setWeek] = useState(() => normalizeWeek(saved));
  const [errors, setErrors] = useState<DayErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const dirty = custom ? !weekEquals(week, saved) : savedIsCustom;
  useUnsavedChanges(dirty && !saving);

  async function put(hours: HoursDay[], message: string) {
    setFormError("");
    setSaving(true);
    try {
      const result = await setCourtSchedule(court.id, toHoursPayload(hours));
      onSaved(result.hours);
      setWeek(normalizeWeek(result.hours));
      setErrors({});
      toast.success(message);
      return true;
    } catch (err) {
      const dayErrors = dayErrorsFrom(err, facilityHours);
      setErrors(dayErrors);
      setOpen(true);
      if (!Object.keys(dayErrors).length) setFormError(getErrorMessage(err));
      else if (err instanceof ApiError && err.code === "OUTSIDE_FACILITY_HOURS") {
        setFormError(err.message || "Some days fall outside the facility hours.");
      }
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function toggleCustom(next: boolean) {
    if (next) {
      setCustom(true);
      setOpen(true);
      return;
    }
    if (!savedIsCustom) {
      setCustom(false);
      setOpen(false);
      setWeek(normalizeWeek(saved));
      return;
    }
    if (!window.confirm(`Reset ${court.name} to the facility hours?`)) return;
    // No DELETE endpoint: "back to facility hours" saves a copy of them.
    if (await put(facilityHours, `${court.name} now follows the facility hours`)) {
      setCustom(false);
      setOpen(false);
    }
  }

  async function save() {
    const clientErrors = validateWeekClient(week);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    await put(week, `Schedule saved for ${court.name}`);
  }

  const summary = savedIsCustom ? "Custom schedule" : "Facility hours";

  return (
    <div className="border-t px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3">
          <Switch checked={custom} onCheckedChange={toggleCustom} disabled={saving} />
          <span className="text-sm font-semibold">Custom schedule</span>
        </label>
        <div className="flex items-center gap-2">
          <Pill tone={savedIsCustom ? "mint" : "neutral"}>{summary}</Pill>
          {custom ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
            >
              {open ? "Hide" : "Edit"}
              <ChevronDown className={cn("transition-transform", open && "rotate-180")} aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>

      {!open ? (
        <p className="mt-2 text-xs text-muted-foreground">
          {normalizeWeek(custom ? week : facilityHours)
            .map((d) => `${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d.day_of_week]} ${describeDay(d)}`)
            .join(" · ")}
        </p>
      ) : (
        <div className="mt-4">
          <WeekHoursEditor
            idPrefix={`court-${court.id}`}
            value={week}
            onChange={setWeek}
            errors={errors}
            disabled={saving}
          />
          {formError ? (
            <FormNotice tone="error" className="mt-4">
              <p>{formError}</p>
            </FormNotice>
          ) : null}
          <SaveBar
            dirty={!weekEquals(week, saved)}
            saving={saving}
            onSave={save}
            onReset={() => {
              setWeek(normalizeWeek(saved));
              setErrors({});
            }}
            label="Save court schedule"
          />
        </div>
      )}
    </div>
  );
}
