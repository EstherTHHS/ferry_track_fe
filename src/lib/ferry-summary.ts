import type { DayRow, MonthSummary } from "@/types/ferry-trip";

/**
 * Totals over a set of recorded days. A taken leg is half a day, so a day
 * counting 1 is full and one above 0 is half; missed and cancelled legs add
 * nothing.
 */
export function summarizeDays(days: DayRow[]): MonthSummary {
  return {
    total_days: days.reduce((sum, d) => sum + d.day_count, 0),
    full_days: days.filter((d) => d.day_count >= 1).length,
    half_days: days.filter((d) => d.day_count > 0 && d.day_count < 1).length,
  };
}
