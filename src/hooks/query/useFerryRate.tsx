import { useQuery } from "@tanstack/react-query";

import { apiClient } from "@/lib/axios";
import type { FerryRateResponse } from "@/types/ferry-rate";

export const ferryRateKey = (month: string) => ["ferry-rates", month] as const;

/**
 * The day rate in effect for one `YYYY-MM` month from `GET /api/ferry-rates`.
 * Never shows another month's rate while loading: a wrong price is worse than
 * a blank one.
 */
export function useFerryRate(month: string) {
  return useQuery({
    queryKey: ferryRateKey(month),
    queryFn: () => apiClient.get<FerryRateResponse>("/api/ferry-rates", { params: { month } }),
  });
}
