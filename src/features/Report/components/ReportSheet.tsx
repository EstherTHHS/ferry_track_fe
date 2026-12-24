import type { Ref } from "react";

import { fromISODate, monthParts } from "@/lib/dates";
import { summarizeDays } from "@/lib/ferry-summary";
import { costForDays, formatMoney } from "@/lib/money";
import type { DayRow, FerryTrip } from "@/types/ferry-trip";

const STATUS_LABEL = { taken: "Taken", missed: "Missed", cancelled: "Cancelled" } as const;

/** Shown where a figure or leg does not exist, so it never reads as 0. */
const NONE = "—";

/** `"2026-12-01"` → `"Tue, Dec 1"`. */
function dayLabel(date: string) {
  return fromISODate(date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** One leg's status with its time underneath. Internal to {@link ReportSheet}. */
function LegCell({ trip }: { trip: FerryTrip | null }) {
  if (!trip) return NONE;
  return (
    <>
      {STATUS_LABEL[trip.status]}{" "}
      {trip.trip_time && <span className="report-sheet__time">{trip.trip_time}</span>}
    </>
  );
}

/**
 * Renders the ferry report document for one month: month and user name, a
 * table of recorded days with each day's count and cost, then the totals. It
 * is the only part of the report page that is printed or saved as an image.
 * Purely presentational; {@link MonthReport} loads the data and owns the
 * controls.
 *
 * @remarks
 * Status: stable — Type: feature section
 *
 * State & behavior: stateless. Totals come from `summarizeDays`, the same
 * rule as the calendar header; total cost is total days × `dayRate`. Missed
 * and cancelled legs are listed but count as 0.
 *
 * Variants:
 * - narrow container — smaller text and padding, and the leg time drops under
 *   the status. Follows the container's width, not the screen's, so the PNG
 *   copy gets the wide layout on a phone.
 * - print — the frame and padding go; the page margin takes over. The PNG
 *   keeps the frame.
 *
 * Composition: takes no children. Its parent must be a size container.
 *
 * Accessibility: an `<article>` with the page `h1`; a real table with column
 * headers and the date as each row's header; totals are a `<dl>`.
 *
 * Test ids: root `report-sheet-root`, heading `report-sheet-title`, name
 * `report-sheet-user-message`, rows `report-sheet-row-<YYYY-MM-DD>`, empty
 * state `report-sheet-empty-message`, totals
 * `report-sheet-total-days-message`, `report-sheet-full-days-message`,
 * `report-sheet-half-days-message`, `report-sheet-day-rate-message`,
 * `report-sheet-total-cost-message`.
 *
 * CSS classes: `report-sheet` (root block, pins a white palette whatever the
 * app theme), `report-sheet__header`, `report-sheet__eyebrow`,
 * `report-sheet__title`, `report-sheet__user`, `report-sheet__table`,
 * `report-sheet__head`, `report-sheet__row`, `report-sheet__heading` with
 * `--number`,
 * `report-sheet__date`, `report-sheet__cell` with `--number` and `--empty`,
 * `report-sheet__time`, `report-sheet__totals`, `report-sheet__total` with
 * `--main`, `report-sheet__total-label`, `report-sheet__total-value`.
 *
 * Edge cases:
 * - No recorded days → one "No ferry days recorded" row and totals of 0.
 * - `dayRate` null → costs show "—" and the totals say "Not set", never 0.
 * - A rate with an odd last decimal makes a half day land on half a cent.
 *   Rows round individually, so they can add up to a cent or two more than
 *   the total, which is computed once from the total days.
 *
 * Dependencies: `summarizeDays`, `costForDays`, `formatMoney`.
 *
 * @example
 * ```tsx
 * <ReportSheet month="2026-12" userName="Esther" days={days} dayRate={12500} />
 * ```
 *
 * @see {@link MonthReport}
 */
export default function ReportSheet({ ref, month, userName, days, dayRate }: ReportSheetProps) {
  const { year, name } = monthParts(month);
  const summary = summarizeDays(days);
  const cost = (count: number) => (dayRate === null ? NONE : formatMoney(costForDays(count, dayRate)));

  return (
    <article ref={ref} className="report-sheet" data-testid="report-sheet-root">
      <header className="report-sheet__header">
        <p className="report-sheet__eyebrow">Ferry report</p>
        <h1 className="report-sheet__title" data-testid="report-sheet-title">
          {name} {year}
        </h1>
        <p className="report-sheet__user" data-testid="report-sheet-user-message">
          {userName}
        </p>
      </header>

      <table className="report-sheet__table">
        <thead className="report-sheet__head">
          <tr>
            <th scope="col" className="report-sheet__heading">
              Date
            </th>
            <th scope="col" className="report-sheet__heading">
              Morning
            </th>
            <th scope="col" className="report-sheet__heading">
              Evening
            </th>
            <th scope="col" className="report-sheet__heading report-sheet__heading--number">
              Days
            </th>
            <th scope="col" className="report-sheet__heading report-sheet__heading--number">
              Cost
            </th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date} className="report-sheet__row" data-testid={`report-sheet-row-${day.date}`}>
              <th scope="row" className="report-sheet__date">
                {dayLabel(day.date)}
              </th>
              <td className="report-sheet__cell">
                <LegCell trip={day.morning} />
              </td>
              <td className="report-sheet__cell">
                <LegCell trip={day.evening} />
              </td>
              <td className="report-sheet__cell report-sheet__cell--number">{day.day_count}</td>
              <td className="report-sheet__cell report-sheet__cell--number">{cost(day.day_count)}</td>
            </tr>
          ))}
          {days.length === 0 && (
            <tr className="report-sheet__row">
              <td
                colSpan={5}
                className="report-sheet__cell report-sheet__cell--empty"
                data-testid="report-sheet-empty-message"
              >
                No ferry days recorded this month.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <dl className="report-sheet__totals">
        <div className="report-sheet__total">
          <dt className="report-sheet__total-label">Total days</dt>
          <dd className="report-sheet__total-value" data-testid="report-sheet-total-days-message">
            {summary.total_days}
          </dd>
        </div>
        <div className="report-sheet__total">
          <dt className="report-sheet__total-label">Full days</dt>
          <dd className="report-sheet__total-value" data-testid="report-sheet-full-days-message">
            {summary.full_days}
          </dd>
        </div>
        <div className="report-sheet__total">
          <dt className="report-sheet__total-label">Half days</dt>
          <dd className="report-sheet__total-value" data-testid="report-sheet-half-days-message">
            {summary.half_days}
          </dd>
        </div>
        <div className="report-sheet__total">
          <dt className="report-sheet__total-label">Day rate</dt>
          <dd className="report-sheet__total-value" data-testid="report-sheet-day-rate-message">
            {dayRate === null ? "Not set" : formatMoney(dayRate)}
          </dd>
        </div>
        <div className="report-sheet__total report-sheet__total--main">
          <dt className="report-sheet__total-label">Total cost</dt>
          <dd className="report-sheet__total-value" data-testid="report-sheet-total-cost-message">
            {dayRate === null ? "Not set" : cost(summary.total_days)}
          </dd>
        </div>
      </dl>
    </article>
  );
}

export type ReportSheetProps = {
  /** Receives the sheet's root element, the node that Save PNG copies. */
  ref?: Ref<HTMLElement>;
  /** `YYYY-MM` named in the heading. */
  month: string;
  /** Printed under the heading. */
  userName: string;
  /** The month's recorded days in date order. */
  days: DayRow[];
  /** Money per day. Null when no rate applies to this month. */
  dayRate: number | null;
};
