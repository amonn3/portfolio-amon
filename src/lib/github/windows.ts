export type YearWindow = { year: number; from: string; to: string; current: boolean };

/**
 * Calendar-year windows (UTC) from the account's creation year up to now.
 * GitHub caps contributionsCollection at one year per query, and calendar
 * years line up with the year selector on the GitHub profile, which makes
 * the totals easy to compare.
 */
export function yearWindows(createdAt: string, now: Date): YearWindow[] {
  const startYear = new Date(createdAt).getUTCFullYear();
  const currentYear = now.getUTCFullYear();
  const windows: YearWindow[] = [];
  for (let year = startYear; year <= currentYear; year++) {
    const current = year === currentYear;
    const from = year === startYear ? new Date(createdAt) : new Date(Date.UTC(year, 0, 1));
    const to = current ? now : new Date(Date.UTC(year, 11, 31, 23, 59, 59));
    windows.push({ year, from: from.toISOString(), to: to.toISOString(), current });
  }
  return windows;
}
