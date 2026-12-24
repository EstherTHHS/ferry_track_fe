import { toMonth } from "@/lib/dates";
import { getCurrentUser } from "@/lib/supabase-server";

import MonthReport from "./components/MonthReport";

/**
 * Renders the monthly ferry report screen for the signed-in user: a thin
 * server shell that reads who is signed in and hands off to
 * {@link MonthReport}. Mounted directly by
 * `src/app/(private)/report/page.tsx`.
 *
 * @remarks
 * Status: stable — Type: feature
 *
 * State & behavior: async Server Component. Reads the user's name once per
 * request via `getCurrentUser`; records, rate and exports live in
 * {@link MonthReport}. Also passes the server's current month, which only
 * matters for the first paint when `month` is absent.
 *
 * Variants: single default appearance.
 *
 * Composition: takes no children. Needs `QueryProvider` above it.
 *
 * Accessibility: the page `h1` is the report sheet's month heading.
 *
 * Test ids: none of its own; see {@link MonthReport}.
 *
 * CSS classes: none of its own.
 *
 * Edge cases:
 * - No session (should not happen behind `src/proxy.ts`) → empty name.
 *
 * Dependencies: {@link MonthReport}, `getCurrentUser`.
 *
 * @example
 * ```tsx
 * <Report month="2026-12" />
 * ```
 *
 * @see {@link MonthReport}
 */
export default async function Report({ month }: ReportProps) {
  const user = await getCurrentUser();

  return <MonthReport month={month} serverMonth={toMonth()} userName={user.name} />;
}

export type ReportProps = {
  /** Validated `YYYY-MM` from the URL. Absent means the current month. */
  month?: string;
};
