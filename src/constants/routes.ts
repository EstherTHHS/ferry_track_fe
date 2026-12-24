export const Routes = {
  HOME: "/",
  LOGIN: "/login",
  REPORT: "/report",
} as const;

/** The report page for one `YYYY-MM` month. */
export const reportPath = (month: string) => `${Routes.REPORT}?month=${month}`;

/** Pages reachable without a session. Everything else redirects to `Routes.LOGIN`. */
export const PUBLIC_PATHS: readonly string[] = [Routes.LOGIN];
