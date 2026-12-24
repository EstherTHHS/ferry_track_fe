"use client";

import { type FormEvent, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSaveFerryRate } from "@/hooks/mutation/useSaveFerryRate";
import { monthParts } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { dayRateTextSchema } from "@/schemas/ferry-rate";

/**
 * Renders the dialog that sets the day rate for one month. Opened by
 * {@link MonthReport} from its "Day rate" button and its missing-rate prompt.
 *
 * @remarks
 * Status: stable — Type: feature dialog
 *
 * State & behavior: controlled by `open`. The field starts from the rate in
 * effect and is reset on every opening. Saving validates with
 * `dayRateTextSchema`, writes only `month`'s own rate through
 * `useSaveFerryRate`, waits for the rates to refetch, then closes. A failure
 * keeps the dialog open with the message.
 *
 * Variants: none; the field and buttons are disabled while saving.
 *
 * Composition: compacto `Dialog`, `Input` and `Button`. Needs `QueryProvider`
 * above it.
 *
 * Accessibility: Radix dialog (focus trap, Esc, focus return). The field has a
 * visible `<label>`, and `aria-invalid` plus `aria-describedby` when refused.
 * The message is `role="alert"`.
 *
 * Test ids: header `rate-dialog-header` (X derives
 * `rate-dialog-header-close-button`), field `rate-dialog-rate-input` (derives
 * `rate-dialog-rate-input-clear-button`), message
 * `rate-dialog-error-message`, cancel `rate-dialog-cancel-button`, save
 * `rate-dialog-save-button`.
 *
 * CSS classes: `rate-editor` (form block), `rate-editor__label`,
 * `rate-editor__input`, `rate-editor__error`.
 *
 * Edge cases:
 * - Saving an unchanged carried-over rate gives the month its own copy, so
 *   later edits to the earlier month no longer reach it.
 * - Commas are accepted only as thousands separators; "1,5" is refused.
 *
 * Dependencies: `useSaveFerryRate`, `dayRateTextSchema`, `formatMoney`.
 *
 * @example
 * ```tsx
 * <RateDialog open={rateOpen} month="2026-12" dayRate={12500} onClose={() => setRateOpen(false)} />
 * ```
 *
 * @see {@link MonthReport}
 */
export default function RateDialog({ open, month, dayRate, onClose }: RateDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <RateForm month={month} dayRate={dayRate} onDone={onClose} />
      </DialogContent>
    </Dialog>
  );
}

export type RateDialogProps = {
  /** Whether the dialog is showing. */
  open: boolean;
  /** `YYYY-MM` the rate is saved for. */
  month: string;
  /** The rate in effect, used as the starting value. Null starts empty. */
  dayRate: number | null;
  /** Fires when the dialog should close: X, Esc, overlay click, Cancel, or a successful save. */
  onClose: () => void;
};

/** The dialog's contents, mounted per opening so the draft resets. Internal to {@link RateDialog}. */
function RateForm({ month, dayRate, onDone }: { month: string; dayRate: number | null; onDone: () => void }) {
  const id = useId();
  const [text, setText] = useState(dayRate === null ? "" : formatMoney(dayRate));
  const [invalid, setInvalid] = useState<string | null>(null);
  const save = useSaveFerryRate();
  const { name, year } = monthParts(month);
  const error = invalid ?? save.error?.message;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = dayRateTextSchema.safeParse(text);
    if (!parsed.success) {
      setInvalid(parsed.error.issues[0].message);
      return;
    }
    setInvalid(null);
    save.mutate({ month, day_rate: parsed.data }, { onSuccess: onDone });
  }

  return (
    <>
      <DialogHeader data-testid="rate-dialog-header">
        <DialogTitle>
          Day rate for {name} {year}
        </DialogTitle>
        <DialogDescription>Also used for later months until you set a new one.</DialogDescription>
      </DialogHeader>

      <DialogBody>
        <form id={`${id}-form`} className="rate-editor" onSubmit={handleSubmit} noValidate>
          <label htmlFor={`${id}-rate`} className="rate-editor__label">
            Money per day
          </label>
          <Input
            id={`${id}-rate`}
            className="rate-editor__input"
            value={text}
            inputMode="decimal"
            autoComplete="off"
            placeholder="12,500"
            onChange={(e) => {
              setText(e.target.value);
              setInvalid(null);
            }}
            disabled={save.isPending}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            data-testid="rate-dialog-rate-input"
          />
          {error && (
            <p id={`${id}-error`} className="rate-editor__error" role="alert" data-testid="rate-dialog-error-message">
              {error}
            </p>
          )}
        </form>
      </DialogBody>

      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" disabled={save.isPending} data-testid="rate-dialog-cancel-button">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" form={`${id}-form`} disabled={save.isPending} data-testid="rate-dialog-save-button">
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}
