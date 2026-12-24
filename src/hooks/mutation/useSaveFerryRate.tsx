import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "@/lib/axios";
import type { StoreFerryRateInput } from "@/schemas/ferry-rate";
import type { FerryRateResponse } from "@/types/ferry-rate";

/**
 * Saves one month's day rate with `PUT /api/ferry-rates`. Refetches every
 * cached rate afterwards, because later months without their own carry it over.
 */
export function useSaveFerryRate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: StoreFerryRateInput) => apiClient.put<FerryRateResponse>("/api/ferry-rates", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ferry-rates"] }),
  });
}
