"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ChevronLeft, ChevronRight, FileDown, ImageDown, Pencil } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { reportPath, Routes } from "@/constants/routes";
import { useFerryRate } from "@/hooks/query/useFerryRate";
import { useFerryTripsMonth } from "@/hooks/query/useFerryTripsMonth";
import { monthParts, shiftMonth, toMonth } from "@/lib/dates";
import { printAs, savePng } from "@/lib/export-element";
import { formatMoney } from "@/lib/money";

import RateDialog from "./RateDialog";
import ReportSheet from "./ReportSheet";

const subscribeNothing = () => () => {};

/** `"2026-12"` → `"December 2026"`. */
function monthLabel(month: string) {
  const { name, year } = monthParts(month);
  return `${name} ${year}`;
}

/**
 * Renders one month's ferry report: a toolbar (back to calendar, previous /
 * next month, day rate, Save PDF, Save PNG) above the {@link ReportSheet}
 * that gets exported. Rendered by `Report`; reach for {@link ReportSheet}
 * alone when only the document is wanted.
 *
 * @remarks
 * Status: stable — Type: feature section
 *
 * State & behavior: the month lives in the URL, so previous / next are links
 * that replace the history entry — the browser's Back returns to the calendar.
 * Without `month` it follows the browser's current month, using `serverMonth`
 * only until hydration. Records come from `useFerryTripsMonth`, whose
 * placeholder rows (the month just left) count as loading here; the rate comes
 * from `useFerryRate`. The sheet shows, and both export buttons enable, only
 * once both have loaded. Save PDF opens the print dialog via `printAs`; Save
 * PNG runs `savePng` on the sheet and is disabled while it works. Both name
 * the file `ferry-report-<YYYY-MM>`.
 *
 * Variants:
 * - loading — a status line in place of the sheet.
 * - failed — an alert with a retry button in place of the sheet.
 * - no rate — the sheet shows days without costs, and a prompt above it opens
 *   {@link RateDialog}.
 * - carried rate — a note names the earlier month the rate comes from.
 *
 * Composition: takes no children. Needs `QueryProvider` above it.
 *
 * Accessibility: icon-only links carry `aria-label`s that name the target
 * month. Loading is `role="status"`; load and export failures are
 * `role="alert"`.
 *
 * Test ids: root `month-report-root`, back `month-report-back-link`, previous
 * `month-report-prev-link`, next `month-report-next-link`, rate
 * `month-report-rate-button`, PDF `month-report-pdf-button`, PNG
 * `month-report-png-button`, loading `month-report-loading-message`, load
 * error `month-report-error-message`, retry `month-report-retry-button`,
 * missing-rate prompt `month-report-no-rate-message` with
 * `month-report-set-rate-button`, carried-rate note
 * `month-report-carried-rate-message`, export error
 * `month-report-export-error-message`.
 *
 * CSS classes: `month-report` (root block), `month-report__toolbar`,
 * `month-report__nav`, `month-report__arrows`, `month-report__tools`,
 * `month-report__tool`, `month-report__notice` with `--error`,
 * `month-report__sheet`. Print styles hide everything but
 * `month-report__sheet`.
 *
 * Edge cases:
 * - A failed background refetch hides the sheet too, so an export never
 *   carries figures known to be possibly stale.
 * - Printing with the browser's own shortcut prints the same sheet, under the
 *   page's normal title.
 *
 * Dependencies: `useFerryTripsMonth`, `useFerryRate`, `printAs`, `savePng`,
 * `lucide-react`, compacto `Button`, {@link RateDialog}, {@link ReportSheet}.
 *
 * @example
 * ```tsx
 * <MonthReport month="2026-12" serverMonth="2026-12" userName="Esther" />
 * ```
 *
 * @see {@link ReportSheet}
 * @see {@link RateDialog}
 */
export default function MonthReport({ month: monthParam, serverMonth, userName }: MonthReportProps) {
  const currentMonth = useSyncExternalStore(
    subscribeNothing,
    () => toMonth(),
    () => serverMonth,
  );
  const month = monthParam ?? currentMonth;

  const [rateOpen, setRateOpen] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const trips = useFerryTripsMonth(month);
  const rateQuery = useFerryRate(month);

  const failed = trips.isError || rateQuery.isError;
  const ready = trips.isSuccess && !trips.isPlaceholderData && rateQuery.isSuccess;
  const rate = rateQuery.data?.rate ?? null;
  const fileName = `ferry-report-${month}`;

  const png = useMutation({
    mutationFn: async () => {
      if (sheetRef.current) await savePng(sheetRef.current, fileName);
    },
    networkMode: "always",
  });

  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  return (
    <main className="month-report" data-testid="month-report-root">
      <div className="month-report__toolbar">
        <div className="month-report__nav">
          <Button asChild variant="ghost">
            <Link href={Routes.HOME} data-testid="month-report-back-link">
              <ArrowLeft aria-hidden="true" />
              Calendar
            </Link>
          </Button>
          <div className="month-report__arrows">
            <Button asChild variant="outline" size="icon">
              <Link
                href={reportPath(previous)}
                replace
                aria-label={`Previous month, ${monthLabel(previous)}`}
                data-testid="month-report-prev-link"
              >
                <ChevronLeft aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="icon">
              <Link
                href={reportPath(next)}
                replace
                aria-label={`Next month, ${monthLabel(next)}`}
                data-testid="month-report-next-link"
              >
                <ChevronRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
        <div className="month-report__tools">
          <Button
            variant="outline"
            className="month-report__tool"
            disabled={!ready || failed}
            onClick={() => setRateOpen(true)}
            data-testid="month-report-rate-button"
          >
            <Pencil aria-hidden="true" />
            Day rate
          </Button>
          <Button
            variant="outline"
            className="month-report__tool"
            disabled={!ready || failed}
            onClick={() => printAs(fileName)}
            data-testid="month-report-pdf-button"
          >
            <FileDown aria-hidden="true" />
            Save PDF
          </Button>
          <Button
            variant="outline"
            className="month-report__tool"
            disabled={!ready || failed || png.isPending}
            onClick={() => png.mutate()}
            data-testid="month-report-png-button"
          >
            <ImageDown aria-hidden="true" />
            {png.isPending ? "Saving…" : "Save PNG"}
          </Button>
        </div>
      </div>

      {png.isError && (
        <p
          className="month-report__notice month-report__notice--error"
          role="alert"
          data-testid="month-report-export-error-message"
        >
          Couldn&apos;t create the PNG. Try again, or use Save PDF.
        </p>
      )}

      {failed ? (
        <div
          className="month-report__notice month-report__notice--error"
          role="alert"
          data-testid="month-report-error-message"
        >
          Couldn&apos;t load the report for {monthLabel(month)}.
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void trips.refetch();
              void rateQuery.refetch();
            }}
            data-testid="month-report-retry-button"
          >
            Try again
          </Button>
        </div>
      ) : !ready ? (
        <p className="month-report__notice" role="status" data-testid="month-report-loading-message">
          Loading {monthLabel(month)}…
        </p>
      ) : (
        <>
          {!rate && (
            <div className="month-report__notice" data-testid="month-report-no-rate-message">
              Set a day rate to see what this month costs.
              <Button size="sm" onClick={() => setRateOpen(true)} data-testid="month-report-set-rate-button">
                Set day rate
              </Button>
            </div>
          )}
          {rate && rate.source_month !== month && (
            <p className="month-report__notice" data-testid="month-report-carried-rate-message">
              Using the {formatMoney(rate.day_rate)} day rate set in {monthLabel(rate.source_month)}.
            </p>
          )}
          <div className="month-report__sheet">
            <ReportSheet
              ref={sheetRef}
              month={month}
              userName={userName}
              days={trips.data.days}
              dayRate={rate?.day_rate ?? null}
            />
          </div>
        </>
      )}

      <RateDialog
        open={rateOpen}
        month={month}
        dayRate={rate?.day_rate ?? null}
        onClose={() => setRateOpen(false)}
      />
    </main>
  );
}

export type MonthReportProps = {
  /** `YYYY-MM` to report on. Absent means the browser's current month. */
  month?: string;
  /** The server's current `YYYY-MM`, used until hydration when `month` is absent. */
  serverMonth: string;
  /** Name printed on the sheet. */
  userName: string;
};
