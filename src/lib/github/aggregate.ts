import { STREAK_TIME_ZONE, dayNumber, localDate } from "./dates";
import type { CalendarDay, Highlights, LanguageShare, Stats, TopRepo, WindowSummary } from "./types";

/** Every known day across all windows, deduped by date and sorted ascending. */
function allDays(windows: WindowSummary[]): CalendarDay[] {
  const byDate = new Map<string, CalendarDay>();
  for (const w of windows) for (const d of w.days) byDate.set(d.date, d);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * All-time highlights: contributions in the current year, the longest run of
 * consecutive days with at least one contribution, and the busiest single day.
 * Ties keep the earliest streak/day. `timeZone` decides what "today" is for
 * the current streak.
 */
export function highlights(windows: WindowSummary[], now: Date, timeZone = STREAK_TIME_ZONE): Highlights {
  const days = allDays(windows);
  const year = now.getUTCFullYear();

  let best = { days: 0, start: null as string | null, end: null as string | null };
  let runStart: string | null = null;
  let runLength = 0;
  let prev: number | null = null;
  let bestDay = { date: null as string | null, count: 0 };
  let thisYear = 0;

  for (const d of days) {
    if (d.date.startsWith(`${year}-`)) thisYear += d.count;
    if (d.count > bestDay.count) bestDay = { date: d.date, count: d.count };

    const n = dayNumber(d.date);
    if (d.count > 0) {
      if (runLength > 0 && prev === n - 1) runLength++;
      else {
        runLength = 1;
        runStart = d.date;
      }
      if (runLength > best.days) best = { days: runLength, start: runStart, end: d.date };
    } else {
      runLength = 0;
    }
    prev = n;
  }

  return {
    thisYear: { year, contributions: thisYear },
    longestStreak: best,
    currentStreak: currentStreak(days, localDate(now, timeZone)),
    bestDay,
  };
}

/** The run ending on the latest contribution day, if that day is no older than yesterday. */
function currentStreak(days: CalendarDay[], today: string): Highlights["currentStreak"] {
  const active = days.filter((d) => d.count > 0).map((d) => dayNumber(d.date));
  const last = active.at(-1);
  if (last === undefined || last < dayNumber(today) - 1) return { days: 0, start: null, end: null };

  const set = new Set(active);
  let first = last;
  while (set.has(first - 1)) first--;
  const date = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);
  return { days: last - first + 1, start: date(first), end: date(last) };
}

export function aggregate(
  login: string,
  windows: WindowSummary[],
  now: Date,
  meta: { updatedAt: string; stale: boolean },
): Stats {
  const totals = {
    commits: 0,
    pullRequests: 0,
    reviews: 0,
    issues: 0,
    contributionsAllTime: 0,
    reposContributedTo: 0,
    privateContributions: 0,
  };
  const repos = new Map<string, TopRepo>();
  const touched = new Set<string>();

  for (const w of windows) {
    totals.commits += w.totals.commits;
    totals.pullRequests += w.totals.pullRequests;
    totals.reviews += w.totals.reviews;
    totals.issues += w.totals.issues;
    totals.contributionsAllTime += w.totals.contributions;
    totals.privateContributions += w.totals.restricted;

    for (const r of w.commitRepos) {
      touched.add(r.nameWithOwner);
      const prev = repos.get(r.nameWithOwner);
      repos.set(r.nameWithOwner, prev ? { ...prev, commits: prev.commits + r.commits } : { ...r });
    }
    for (const name of w.otherRepos) touched.add(name);
  }
  totals.reposContributedTo = touched.size;

  const topRepos = [...repos.values()]
    .sort((a, b) => b.commits - a.commits || a.nameWithOwner.localeCompare(b.nameWithOwner))
    .slice(0, 3);

  const byLanguage = new Map<string, LanguageShare>();
  for (const r of repos.values()) {
    if (!r.language) continue;
    const prev = byLanguage.get(r.language.name);
    byLanguage.set(r.language.name, { ...r.language, commits: (prev?.commits ?? 0) + r.commits });
  }
  const languages = [...byLanguage.values()].sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name));

  return {
    login,
    updatedAt: meta.updatedAt,
    stale: meta.stale,
    totals,
    highlights: highlights(windows, now),
    topRepos,
    languages,
  };
}
