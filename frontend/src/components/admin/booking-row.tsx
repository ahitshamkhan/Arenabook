"use client";

// Client component: booking actions, their dialogs, and live countdowns.

import { useState, type FormEvent } from "react";
import { Check, CheckCheck, Loader2, Phone, UserX, X } from "lucide-react";
import { toast } from "sonner";

import { BookingStatusBadge } from "@/components/booking/booking-status-badge";
import { HoldCountdown } from "@/components/booking/hold-countdown";
import { Field, FormNotice, SubmitButton, describedBy } from "@/components/forms/form-parts";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { bookingChangedMessage, currentStatusFrom, hasCode } from "@/lib/api/booking-errors";
import { getErrorMessage } from "@/lib/api/errors";
import { SPORT_LABELS } from "@/lib/api/labels";
import type { AdminBooking } from "@/lib/api/models";
import { approveBooking, completeBooking, markNoShow, rejectBooking } from "@/lib/api/services/admin-bookings";
import { fieldErrorsFrom } from "@/lib/api/validation";
import { useCountdown } from "@/lib/hooks/use-countdown";
import { formatMoney } from "@/lib/money";
import { formatLocalDate, formatLocalTime, toIsoUtc, toLocalParts } from "@/lib/time";

const NO_SHOW_GRACE_MINUTES = 15;

type Action = "approve" | "reject" | "complete" | "no-show";

type BookingRowProps = {
  booking: AdminBooking;
  actionable: boolean;
  onPatch: (id: string, patch: Partial<AdminBooking>) => void;
  /** Stable re-fetch of the list. */
  refresh: () => void;
};

export function BookingRow({ booking: b, actionable, onPatch, refresh }: BookingRowProps) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [dialog, setDialog] = useState<"reject" | "complete" | "no-show" | null>(null);

  /** Runs an action. Conflicts are handled here; other errors are returned for the caller to show. */
  async function run(action: Action, call: () => Promise<AdminBooking>, done: string): Promise<unknown> {
    setBusy(action);
    try {
      const updated = await call();
      setDialog(null);
      toast.success(done);
      onPatch(b.id, updated);
      return null;
    } catch (err) {
      if (!hasCode(err, "INVALID_STATE")) return err;
      const status = currentStatusFrom(err);
      setDialog(null);
      toast.info(bookingChangedMessage(status));
      if (status) onPatch(b.id, { status });
      else refresh();
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function runWithToast(action: Action, call: () => Promise<AdminBooking>, done: string) {
    const err = await run(action, call, done);
    if (!err) return;
    setDialog(null);
    if (hasCode(err, "SESSION_NOT_ENDED", "GRACE_PERIOD_NOT_OVER")) {
      const endAt = err.details.end_at;
      const ends = typeof endAt === "string" ? ` It ends at ${formatLocalTime(endAt)} on ${formatLocalDate(toLocalParts(endAt).date)}.` : "";
      toast.error(action === "complete" ? "This session hasn't ended yet" : "Too early to mark a no-show", {
        description: getErrorMessage(err) + ends,
      });
      refresh(); // Our copy of the times was out of date.
      return;
    }
    toast.error("Couldn't update this booking", { description: getErrorMessage(err) });
  }

  const name = b.user.full_name;
  return (
    <article aria-label={`${name}, ${b.court.name}`} className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)_8rem]">
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          <a
            href={`tel:${b.user.phone}`}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-primary sm:min-h-0"
          >
            <Phone className="size-3.5" aria-hidden />
            {b.user.phone}
          </a>
        </div>
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{b.court.name}</p>
          <p className="text-muted-foreground">
            {SPORT_LABELS[b.court.sport_code]} · {b.facility.name}
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">{formatLocalDate(toLocalParts(b.start_at).date)}</p>
          <p className="text-muted-foreground">
            {formatLocalTime(b.start_at)} – {formatLocalTime(b.end_at)}
          </p>
        </div>
        <p className="font-display text-3xl leading-none tracking-wide text-primary lg:text-right">
          {formatMoney(b.total)}
        </p>
      </div>

      {b.status === "REJECTED" && b.rejection_reason ? (
        <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm break-words">
          <span className="font-semibold">Reason:</span> {b.rejection_reason}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <BookingStatusBadge status={b.status} />
          {b.status === "PENDING" && b.hold_expires_at ? (
            <HoldCountdown expiresAt={b.hold_expires_at} onExpire={refresh} className="text-[#8a4b0f]" />
          ) : null}
        </div>

        {actionable && b.status === "PENDING" ? (
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" className="h-11" onClick={() => setDialog("reject")} disabled={busy !== null}>
              <X aria-hidden />
              Reject
            </Button>
            <Button
              className="h-11"
              onClick={() => void runWithToast("approve", () => approveBooking(b.id), `Approved ${name}'s booking`)}
              disabled={busy !== null}
            >
              {busy === "approve" ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
              Approve
            </Button>
          </div>
        ) : null}
        {actionable && b.status === "CONFIRMED" ? (
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <TimedButton
              allowedAt={toIsoUtc(new Date(new Date(b.start_at).getTime() + NO_SHOW_GRACE_MINUTES * 60_000))}
              reason="Available 15 minutes after the start"
              icon={UserX}
              label="Mark no-show"
              variant="outline"
              disabled={busy !== null}
              onClick={() => setDialog("no-show")}
            />
            <TimedButton
              allowedAt={b.end_at}
              reason="Available when the session ends"
              icon={CheckCheck}
              label="Mark completed"
              disabled={busy !== null}
              onClick={() => setDialog("complete")}
            />
          </div>
        ) : null}
      </div>

      {dialog === "reject" ? (
        <RejectDialog
          booking={b}
          onClose={() => setDialog(null)}
          onReject={(reason) => run("reject", () => rejectBooking(b.id, reason), `Rejected ${name}'s request`)}
        />
      ) : null}
      <ConfirmDialog
        open={dialog === "complete"}
        busy={busy === "complete"}
        title="Mark as completed?"
        description={`${name}, ${b.court.name}. The session ended at ${formatLocalTime(b.end_at)} on ${formatLocalDate(toLocalParts(b.end_at).date)}. You can't undo this.`}
        confirmLabel="Mark completed"
        onClose={() => setDialog(null)}
        onConfirm={() =>
          void runWithToast("complete", () => completeBooking(b.id), `Marked ${name}'s session as completed`)
        }
      />
      <ConfirmDialog
        open={dialog === "no-show"}
        busy={busy === "no-show"}
        title="Mark as no-show?"
        description={`This records that ${name} didn't turn up. You can't undo this.`}
        confirmLabel="Mark no-show"
        destructive
        onClose={() => setDialog(null)}
        onConfirm={() => void runWithToast("no-show", () => markNoShow(b.id), `Marked ${name} as a no-show`)}
      />
    </article>
  );
}

/** Disabled, with a tooltip saying why, until `allowedAt`. Enables itself when that moment passes. */
function TimedButton({
  allowedAt,
  reason,
  icon: Icon,
  label,
  variant,
  disabled,
  onClick,
}: {
  allowedAt: string;
  /** Start of the tooltip; the exact time is added. */
  reason: string;
  icon: typeof UserX;
  label: string;
  variant?: "outline";
  disabled: boolean;
  onClick: () => void;
}) {
  const { expired: allowed } = useCountdown(allowedAt);
  const content = (
    <>
      <Icon aria-hidden />
      {label}
    </>
  );
  if (allowed) {
    return (
      <Button variant={variant} className="h-11" onClick={onClick} disabled={disabled}>
        {content}
      </Button>
    );
  }
  const text = `${reason}, from ${formatLocalTime(allowedAt)} on ${formatLocalDate(toLocalParts(allowedAt).date)}.`;
  return (
    <Tooltip>
      {/* aria-disabled, not disabled: a disabled button gets no hover or focus, so no tooltip. */}
      <TooltipTrigger
        render={
          <Button
            variant={variant}
            aria-disabled
            className="h-11 cursor-not-allowed opacity-50"
            // Touch screens have no hover: a tap explains it instead.
            onClick={() => toast.info("Not available yet", { description: text })}
          />
        }
      >
        {content}
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  );
}

function ConfirmDialog({
  open,
  busy,
  title,
  description,
  confirmLabel,
  destructive,
  onClose,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <AlertDialogContent className="gap-6 rounded-2xl p-6 data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6">
          <AlertDialogCancel className="h-11" disabled={busy}>
            Cancel
          </AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            className="h-11"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Mounted only while open, so it always starts empty. */
function RejectDialog({
  booking: b,
  onClose,
  onReject,
}: {
  booking: AdminBooking;
  onClose: () => void;
  /** Resolves with an error to show here, or null when handled. */
  onReject: (reason: string) => Promise<unknown>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const formId = `reject-${b.id}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = reason.trim();
    if (!value) {
      setError("Give the customer a reason.");
      return;
    }
    setFormError("");
    setBusy(true);
    const err = await onReject(value);
    if (!err) return; // The dialog has been closed.
    setBusy(false);
    const field = fieldErrorsFrom(err).reason;
    if (field) setError(field);
    else setFormError(getErrorMessage(err));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="gap-6 rounded-2xl p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl leading-none tracking-wide uppercase">
            Reject this request?
          </DialogTitle>
          <DialogDescription>
            {b.user.full_name}, {b.court.name}. The slot is released, and the customer sees your reason.
          </DialogDescription>
        </DialogHeader>
        <form id={formId} noValidate onSubmit={submit} className="space-y-4">
          <Field id={`${formId}-reason`} label="Reason" error={error}>
            <Textarea
              id={`${formId}-reason`}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError("");
              }}
              placeholder="e.g. The court is closed for maintenance that evening."
              required
              autoFocus
              {...describedBy(`${formId}-reason`, error)}
            />
          </Field>
          {formError ? (
            <FormNotice tone="error">
              <p>{formError}</p>
            </FormNotice>
          ) : null}
        </form>
        <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl px-6 sm:items-center">
          <Button variant="outline" className="h-12" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <SubmitButton
            form={formId}
            submitting={busy}
            submittingLabel="Rejecting…"
            className="mt-0 bg-destructive text-white hover:bg-destructive/90 sm:w-auto"
          >
            Reject request
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
