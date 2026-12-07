/**
 * The time zone that decides what "today" is for streaks. GitHub buckets
 * contributions by UTC day, which flips to tomorrow at 21:00 in São Paulo.
 */
export const STREAK_TIME_ZONE = "America/Sao_Paulo";

/** The calendar date (YYYY-MM-DD) that `now` falls on in `timeZone`. */
export function localDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const DAY_MS = 86_400_000;

/** Days since the Unix epoch for a YYYY-MM-DD date, so consecutive dates differ by 1. */
export const dayNumber = (date: string) => Math.round(Date.parse(date + "T00:00:00Z") / DAY_MS);
