"use client";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import { fmt, useStats } from "./use-stats";

const DATE_OPTS: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };
const toDate = (d: string) => new Date(d + "T00:00:00Z");

function formatDate(date: string, locale: Locale) {
  return toDate(date).toLocaleDateString(LOCALES[locale].intl, DATE_OPTS);
}

/** "Nov 8 – 24, 2026" / "8 – 24 de nov. de 2026": shares the month and year when they repeat. */
function formatRange(start: string, end: string, locale: Locale) {
  if (start === end) return formatDate(start, locale);
  return new Intl.DateTimeFormat(LOCALES[locale].intl, DATE_OPTS).formatRange(toDate(start), toDate(end));
}

function Card({ label, value, unit, note }: { label: string; value?: string; unit?: string; note?: string }) {
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-surface/40 p-5 sm:p-7">
      <h3 className="text-xs uppercase tracking-[0.14em] text-muted md:min-h-8">{label}</h3>
      <p className="mt-4 font-display text-6xl leading-none tracking-tight text-accent tabular-nums sm:mt-6 sm:text-8xl">
        {value ?? <span className="skeleton inline-block h-14 w-28 align-bottom sm:h-16 sm:w-32" />}
      </p>
      <p className="mt-3 min-h-5 text-sm">{unit}</p>
      <p className="mt-1 min-h-4 font-mono text-xs text-muted">{note}</p>
    </div>
  );
}

export function Highlights({ locale }: { locale: Locale }) {
  const t = dict[locale].highlights;
  const { data, error } = useStats();

  if (error && !data) return <p className="text-sm text-muted">{t.unavailable}</p>;

  const h = data?.highlights;

  return (
    <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
      <Card
        label={h ? t.thisYear(h.thisYear.year) : t.thisYearGeneric}
        value={h ? fmt(h.thisYear.contributions, locale) : undefined}
        unit={h ? t.bestDayUnit(h.thisYear.contributions) : undefined}
        note={h ? t.thisYearNote : undefined}
      />
      <Card
        label={t.streak}
        value={h ? fmt(h.longestStreak.days, locale) : undefined}
        unit={h ? t.streakUnit(h.longestStreak.days) : undefined}
        note={
          h
            ? h.longestStreak.start && h.longestStreak.end
              ? formatRange(h.longestStreak.start, h.longestStreak.end, locale)
              : t.none
            : undefined
        }
      />
      <Card
        label={t.bestDay}
        value={h ? fmt(h.bestDay.count, locale) : undefined}
        unit={h ? t.bestDayUnit(h.bestDay.count) : undefined}
        note={h ? (h.bestDay.date ? t.bestDayOn(formatDate(h.bestDay.date, locale)) : t.none) : undefined}
      />
    </div>
  );
}
