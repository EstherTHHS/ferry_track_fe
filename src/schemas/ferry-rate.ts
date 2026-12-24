import { z } from "zod";

import { monthSchema } from "./ferry-trip";

/** Largest value the `numeric(12, 2)` column holds. */
const MAX_DAY_RATE = 9_999_999_999.99;

const DECIMALS_MESSAGE = "Use at most 2 decimals.";

export const dayRateSchema = z
  .number("Enter a number.")
  .min(0, "The day rate must be 0 or more.")
  .max(MAX_DAY_RATE, "The day rate is too large.")
  .refine((value) => /^\d+(\.\d{1,2})?$/.test(String(value)), DECIMALS_MESSAGE);

export const storeFerryRateSchema = z.object({
  month: monthSchema,
  day_rate: dayRateSchema,
});

export type StoreFerryRateInput = z.infer<typeof storeFerryRateSchema>;

/**
 * The day rate as typed into a text field, to a number. Commas are accepted
 * only as thousands separators, so "1,5" is refused rather than read as 15.
 */
export const dayRateTextSchema = z
  .string()
  .trim()
  .min(1, "Enter a day rate.")
  .regex(/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/, "Enter a number, like 12,500 or 12500.50.")
  .regex(/^[^.]*(\.\d{1,2})?$/, DECIMALS_MESSAGE)
  .transform((text) => Number(text.replaceAll(",", "")))
  .pipe(dayRateSchema);
