import type { NextRequest } from "next/server";
import { apiError, serverError, unauthenticated, validationError } from "@/lib/api-response";
import { toMonth } from "@/lib/dates";
import { getAuthedSupabase } from "@/lib/supabase-server";
import { storeFerryRateSchema } from "@/schemas/ferry-rate";
import { monthQuerySchema } from "@/schemas/ferry-trip";
import type { FerryRateResponse } from "@/types/ferry-rate";
import { effectiveRate, upsertRate } from "./_lib/repository";

/** GET /api/ferry-rates?month=YYYY-MM — the rate in effect for that month, or null. */
export async function GET(request: NextRequest) {
  const auth = await getAuthedSupabase(request);
  if (!auth) return unauthenticated();

  const query = monthQuerySchema.safeParse({
    month: request.nextUrl.searchParams.get("month") || undefined,
  });
  if (!query.success) return validationError(query.error);

  const month = query.data.month ?? toMonth();

  try {
    const body: FerryRateResponse = { month, rate: await effectiveRate(auth.supabase, month) };

    return Response.json(body);
  } catch {
    return serverError();
  }
}

/** PUT /api/ferry-rates — create or replace one month's rate. */
export async function PUT(request: Request) {
  const auth = await getAuthedSupabase(request);
  if (!auth) return unauthenticated();

  const json = await request.json().catch(() => undefined);
  if (json === undefined) return apiError(400, "Request body must be JSON.", "invalid_json");

  const input = storeFerryRateSchema.safeParse(json);
  if (!input.success) return validationError(input.error);

  const { month, day_rate } = input.data;

  try {
    const body: FerryRateResponse = {
      month,
      rate: await upsertRate(auth.supabase, auth.userId, month, day_rate),
    };

    return Response.json(body);
  } catch {
    return serverError();
  }
}
