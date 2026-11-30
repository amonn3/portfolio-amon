import type { CalendarDay, Stats, TopRepo, WindowSummary } from "./types";

const DAY_MS = 86_400_000;

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

/** Last 12 months, starting on a Sunday so the heatmap columns are full weeks. */
export function lastYearCalendar(windows: WindowSummary[], now: Date): CalendarDay[] {
  const byDate = new Map<string, CalendarDay>();
  for (const w of windows) for (const d of w.days) byDate.set(d.date, d);

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(today.getTime() - 364 * DAY_MS);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const out: CalendarDay[] = [];
  for (let t = start.getTime(); t <= today.getTime(); t += DAY_MS) {
    const date = isoDate(new Date(t));
    out.push(byDate.get(date) ?? { date, count: 0, color: "#ebedf0", level: "NONE" });
  }
  return out;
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

  return {
    login,
    updatedAt: meta.updatedAt,
    stale: meta.stale,
    totals,
    calendar: lastYearCalendar(windows, now),
    topRepos,
  };
}
