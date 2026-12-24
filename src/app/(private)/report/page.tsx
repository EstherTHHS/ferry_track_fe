import type { Metadata } from "next";

import Report from "@/features/Report/Report";
import { monthQuerySchema } from "@/schemas/ferry-trip";

export const metadata: Metadata = {
  title: "Report · Ferry Track",
};

export default async function Page({ searchParams }: PageProps<"/report">) {
  const query = monthQuerySchema.safeParse(await searchParams);

  return <Report month={query.data?.month} />;
}
