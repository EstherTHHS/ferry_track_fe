/**
 * `days` × `dayRate`, rounded to 2 decimals. Works in hundredths because both
 * inputs are exact there (days come in halves), so no float error builds up.
 */
export function costForDays(days: number, dayRate: number): number {
  return Math.round(days * Math.round(dayRate * 100)) / 100;
}

/** `12500` → `"12,500"`, `12500.5` → `"12,500.50"`. No currency symbol. */
export function formatMoney(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}
