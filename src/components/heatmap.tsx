"use client";
import { useEffect, useMemo, useRef } from "react";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import type { CalendarDay, ContributionLevel } from "@/lib/github/types";
import { fmt, useStats } from "./use-stats";

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 28;
const TOP = 18;
const LEVEL_INDEX: Record<ContributionLevel, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};
const WEEKS_FALLBACK = 53;

function toWeeks(days: CalendarDay[]) {
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

function monthName(month: number, locale: Locale) {
  return new Date(Date.UTC(2000, month, 1))
    .toLocaleDateString(LOCALES[locale].intl, { month: "short", timeZone: "UTC" })
    .replace(".", "");
}

function label(d: CalendarDay, locale: Locale) {
  const date = new Date(d.date + "T00:00:00Z").toLocaleDateString(LOCALES[locale].intl, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  return dict[locale].calendar.day(d.count, fmt(d.count, locale), date);
}

export function Heatmap({ locale }: { locale: Locale }) {
  const t = dict[locale].calendar;
  const { data, error } = useStats();
  const scroller = useRef<HTMLDivElement>(null);
  const weeks = useMemo(() => (data ? toWeeks(data.calendar) : []), [data]);
  const total = useMemo(() => (data ? data.calendar.reduce((s, d) => s + d.count, 0) : 0), [data]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth; // most recent weeks first on small screens
  }, [weeks.length]);

  const cols = weeks.length || WEEKS_FALLBACK;
  const width = LEFT + cols * STEP;
  const height = TOP + 7 * STEP;

  const monthLabels = weeks.flatMap((w, i) => {
    const first = w.find((d) => d.date.endsWith("-01"));
    if (!first || i > cols - 2) return [];
    return [{ x: LEFT + i * STEP, text: monthName(Number(first.date.slice(5, 7)) - 1, locale) }];
  });

  return (
    <figure>
      <figcaption className="mb-3 min-h-5 text-sm text-muted">
        {data ? t.total(fmt(total, locale)) : error ? t.unavailable : "\u00a0"}
      </figcaption>
      <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-2" tabIndex={0} aria-label={t.scrollable}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width={width}
          height={height}
          className="block min-w-[640px] max-w-full"
          style={{ width: "100%", height: "auto" }}
          role="img"
          aria-label={data ? t.aria(fmt(total, locale)) : t.loading}
        >
          {t.weekdays.map((d, i) => (
            <text key={d} x={0} y={TOP + (1 + i * 2) * STEP + CELL - 2} className="fill-muted font-mono" fontSize={9}>
              {d}
            </text>
          ))}
          {monthLabels.map((m) => (
            <text key={m.x} x={m.x} y={10} className="fill-muted font-mono" fontSize={9}>
              {m.text}
            </text>
          ))}
          {data
            ? weeks.map((w, wi) =>
                w.map((d, di) => (
                  <rect
                    key={d.date}
                    x={LEFT + wi * STEP}
                    y={TOP + di * STEP}
                    width={CELL}
                    height={CELL}
                    rx={2}
                    style={{ fill: `var(--heat-${LEVEL_INDEX[d.level]})` }}
                  >
                    <title>{label(d, locale)}</title>
                  </rect>
                )),
              )
            : Array.from({ length: cols * 7 }, (_, i) => (
                <rect
                  key={i}
                  x={LEFT + Math.floor(i / 7) * STEP}
                  y={TOP + (i % 7) * STEP}
                  width={CELL}
                  height={CELL}
                  rx={2}
                  className={error ? "" : "skeleton"}
                  style={{ fill: "var(--heat-0)" }}
                />
              ))}
        </svg>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 font-mono text-[11px] text-muted" aria-hidden>
        {t.less}
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="inline-block size-[11px] rounded-[2px]" style={{ background: `var(--heat-${l})` }} />
        ))}
        {t.more}
      </div>
    </figure>
  );
}
