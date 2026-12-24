import type { SupabaseClient } from "@supabase/supabase-js";
import type { EffectiveFerryRate } from "@/types/ferry-rate";

/**
 * Every ferry-rate query the API makes, in one place. All calls run under RLS
 * as the signed-in user, so ownership is enforced by the database, not by
 * these functions. Months are `YYYY-MM` here and the 1st of the month in the
 * table.
 */

const COLUMNS = "month, day_rate";

type FerryRateRow = { month: string; day_rate: number | string };

const toRate = (row: FerryRateRow): EffectiveFerryRate => ({
  day_rate: Number(row.day_rate),
  source_month: row.month.slice(0, 7),
});

/** The rate `month` is charged at: its own, else the most recent earlier one. */
export async function effectiveRate(
  supabase: SupabaseClient,
  month: string,
): Promise<EffectiveFerryRate | null> {
  const { data, error } = await supabase
    .from("ferry_rates")
    .select(COLUMNS)
    .lte("month", `${month}-01`)
    .order("month", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;

  return data ? toRate(data as FerryRateRow) : null;
}

/** Set one month's rate, replacing any it already had. Other rows are untouched. */
export async function upsertRate(
  supabase: SupabaseClient,
  userId: string,
  month: string,
  dayRate: number,
): Promise<EffectiveFerryRate> {
  const { data, error } = await supabase
    .from("ferry_rates")
    .upsert(
      { user_id: userId, month: `${month}-01`, day_rate: dayRate },
      { onConflict: "user_id,month" },
    )
    .select(COLUMNS)
    .single();

  if (error) throw error;

  return toRate(data as FerryRateRow);
}
