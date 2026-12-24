/** The day rate a month is charged at, and where it was set. */
export interface EffectiveFerryRate {
  /** Money per ferry day. */
  day_rate: number;
  /** `YYYY-MM` the rate was saved for: the requested month, or an earlier one it carries over from. */
  source_month: string;
}

/** GET /api/ferry-rates and PUT /api/ferry-rates */
export interface FerryRateResponse {
  month: string;
  /** Null when neither this month nor any earlier one has a rate. */
  rate: EffectiveFerryRate | null;
}
