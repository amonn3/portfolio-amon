import { GitHubError } from "./client";
import type { RawWindow } from "./query";
import type { CalendarDay, ContributionLevel, TopRepo, WindowSummary } from "./types";

const LEVELS = new Set<ContributionLevel>([
  "NONE",
  "FIRST_QUARTILE",
  "SECOND_QUARTILE",
  "THIRD_QUARTILE",
  "FOURTH_QUARTILE",
]);

/**
 * Turns a raw GitHub response into a WindowSummary. This is the privacy
 * boundary: anything with isPrivate !== false is dropped here, before the
 * data is cached, aggregated or returned.
 */
export function sanitizeWindow(raw: RawWindow, from: string, to: string): WindowSummary {
  const c = raw.user?.contributionsCollection;
  if (!c) throw new GitHubError("User not found", "not_found");

  const days: CalendarDay[] = c.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      color: d.color,
      level: LEVELS.has(d.contributionLevel as ContributionLevel)
        ? (d.contributionLevel as ContributionLevel)
        : "NONE",
    })),
  );

  const commitRepos: TopRepo[] = [];
  for (const entry of c.commitContributionsByRepository) {
    const r = entry.repository;
    if (!r || r.isPrivate !== false) continue;
    commitRepos.push({
      nameWithOwner: r.nameWithOwner,
      url: r.url,
      commits: entry.contributions.totalCount,
      ...(r.primaryLanguage
        ? { language: { name: r.primaryLanguage.name, color: r.primaryLanguage.color ?? "#8b8b8b" } }
        : {}),
    });
  }

  const otherRepos = [
    ...c.pullRequestContributionsByRepository,
    ...c.pullRequestReviewContributionsByRepository,
    ...c.issueContributionsByRepository,
  ]
    .map((e) => e.repository)
    .filter((r): r is NonNullable<typeof r> => !!r && r.isPrivate === false)
    .map((r) => r.nameWithOwner);

  return {
    from,
    to,
    totals: {
      commits: c.totalCommitContributions,
      pullRequests: c.totalPullRequestContributions,
      reviews: c.totalPullRequestReviewContributions,
      issues: c.totalIssueContributions,
      restricted: c.restrictedContributionsCount,
      contributions: c.contributionCalendar.totalContributions,
    },
    days,
    commitRepos,
    otherRepos: [...new Set(otherRepos)],
  };
}
