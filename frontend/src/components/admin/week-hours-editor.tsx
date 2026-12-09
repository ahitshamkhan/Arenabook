"use client";

// Client component: controlled editor with switches and time inputs.

import { AlertCircle, Copy, Moon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DAY_NAMES } from "@/lib/api/labels";
import type { DayOfWeek, HoursDay } from "@/lib/api/models";
import { DEFAULT_CLOSE, DEFAULT_OPEN, normalizeWeek, runsPastMidnight, type DayErrors } from "@/lib/hours";
import { cn } from "@/lib/utils";

type WeekHoursEditorProps = {
  /** Unique per editor on the page, used for input ids. */
  idPrefix: string;
  value: HoursDay[];
  onChange: (week: HoursDay[]) => void;
  errors?: DayErrors;
  disabled?: boolean;
};

/** Monday to Sunday: open switch, opening and closing times, past-midnight note. */
export function WeekHoursEditor({ idPrefix, value, onChange, errors = {}, disabled }: WeekHoursEditorProps) {
  const week = normalizeWeek(value);

  function update(day: DayOfWeek, patch: Partial<HoursDay>) {
    onChange(week.map((d) => (d.day_of_week === day ? { ...d, ...patch } : d)));
  }

  function setOpen(day: HoursDay, open: boolean) {
    update(day.day_of_week, {
      is_closed: !open,
      opens_at: open ? (day.opens_at ?? DEFAULT_OPEN) : day.opens_at,
      closes_at: open ? (day.closes_at ?? DEFAULT_CLOSE) : day.closes_at,
    });
  }

  function copyMondayToAll() {
    const monday = week[0];
    onChange(week.map((d) => ({ ...monday, day_of_week: d.day_of_week })));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={copyMondayToAll} disabled={disabled}>
          <Copy aria-hidden />
          Copy Monday to all days
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {week.map((day) => {
          const name = DAY_NAMES[day.day_of_week];
          const id = `${idPrefix}-day-${day.day_of_week}`;
          const error = errors[day.day_of_week];
          const late = runsPastMidnight(day);
          const describedBy = [error ? `${id}-error` : "", late ? `${id}-note` : ""].filter(Boolean).join(" ") || undefined;
          return (
            <li
              key={day.day_of_week}
              className={cn(
                "grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 rounded-xl border px-4 py-3 transition-colors sm:grid-cols-[9rem_7rem_1fr]",
                day.is_closed ? "bg-muted/60" : "bg-card",
                error && "border-destructive/40 bg-destructive/[0.03]",
              )}
            >
              <span id={`${id}-label`} className="text-sm font-semibold">
                {name}
              </span>
              <label className="flex items-center justify-end gap-2.5 sm:justify-start">
                <Switch
                  checked={!day.is_closed}
                  onCheckedChange={(open) => setOpen(day, open)}
                  disabled={disabled}
                  aria-labelledby={`${id}-label ${id}-state`}
                />
                <span id={`${id}-state`} className="w-12 text-xs font-bold tracking-[0.08em] text-muted-foreground uppercase">
                  {day.is_closed ? "Closed" : "Open"}
                </span>
              </label>

              <div className="col-span-2 sm:col-span-1">
                {day.is_closed ? (
                  <p className="text-sm text-muted-foreground">Closed all day</p>
                ) : (
                  // Mobile: "Opens [time]" / "Closes [time]" rows. sm+: one line, "09:00 to 22:00".
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor={`${id}-open`}
                        className="w-14 shrink-0 text-xs font-semibold text-muted-foreground sm:sr-only"
                      >
                        Opens<span className="sr-only"> on {name}</span>
                      </label>
                      <Input
                        id={`${id}-open`}
                        type="time"
                        step={1800}
                        value={day.opens_at ?? ""}
                        onChange={(e) => update(day.day_of_week, { opens_at: e.target.value || null })}
                        disabled={disabled}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={describedBy}
                        className="h-11 min-w-0 flex-1 px-4 sm:w-[9.5rem] sm:flex-none"
                      />
                    </div>
                    <span aria-hidden className="hidden text-muted-foreground sm:inline">
                      to
                    </span>
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor={`${id}-close`}
                        className="w-14 shrink-0 text-xs font-semibold text-muted-foreground sm:sr-only"
                      >
                        Closes<span className="sr-only"> on {name}</span>
                      </label>
                      <Input
                        id={`${id}-close`}
                        type="time"
                        step={1800}
                        value={day.closes_at ?? ""}
                        onChange={(e) => update(day.day_of_week, { closes_at: e.target.value || null })}
                        disabled={disabled}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={describedBy}
                        className="h-11 min-w-0 flex-1 px-4 sm:w-[9.5rem] sm:flex-none"
                      />
                    </div>
                    {late ? (
                      <span
                        id={`${id}-note`}
                        className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-mint/70 px-2.5 py-1 text-xs font-semibold text-primary"
                      >
                        <Moon className="size-3.5" aria-hidden />
                        Closes after midnight (next day)
                      </span>
                    ) : null}
                  </div>
                )}
                {error ? (
                  <p id={`${id}-error`} className="mt-2 flex items-start gap-1.5 text-xs font-medium text-destructive">
                    <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
                    {error}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
