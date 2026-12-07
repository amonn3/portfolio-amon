/** Public API contract for GET /api/github-stats. */
export type ContributionLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

export type CalendarDay = {
  date: string; // YYYY-MM-DD
  count: number;
  color: string;
  level: ContributionLevel;
};

export type Language = { name: string; color: string };

/** Commits per primary language, summed over public repositories only. */
export type LanguageShare = Language & { commits: number };

export type TopRepo = {
  nameWithOwner: string;
  url: string;
  commits: number;
  language?: Language;
};

export type Stats = {
  login: string;
  updatedAt: string; // ISO, when the current-year window was last fetched from GitHub
  stale: boolean;
  totals: {
    commits: number;
    pullRequests: number;
    reviews: number;
    issues: number;
    contributionsAllTime: number;
    reposContributedTo: number; // public repos only, deduped
    privateContributions: number; // aggregate only, never itemised
  };
  highlights: Highlights;
  topRepos: TopRepo[]; // public only, top 3 by commits
  languages: LanguageShare[]; // public only, sorted by commits desc
};

export type Highlights = {
  /** Contributions in the current UTC calendar year (private work included as counts). */
  thisYear: { year: number; contributions: number };
  /** Longest run of consecutive days with at least one contribution, all time. */
  longestStreak: { days: number; start: string | null; end: string | null };
  /**
   * The run of consecutive contribution days that is still alive: it ends
   * today or yesterday in São Paulo time (or on the UTC day ahead, where
   * GitHub files evening contributions). A day with nothing yet doesn't
   * break it; `days` is 0 once yesterday passes with no contribution.
   */
  currentStreak: { days: number; start: string | null; end: string | null };
  /** Busiest single day, all time. */
  bestDay: { date: string | null; count: number };
};

/**
 * One sanitized contributionsCollection window. This is the shape that gets
 * cached, so it must never contain anything about private repositories
 * beyond the aggregate counts GitHub already folds into the totals.
 */
export type WindowSummary = {
  from: string;
  to: string;
  totals: {
    commits: number;
    pullRequests: number;
    reviews: number;
    issues: number;
    restricted: number;
    contributions: number;
  };
  days: CalendarDay[];
  /** Public repositories with commit contributions in this window. */
  commitRepos: TopRepo[];
  /** Public repositories touched by PRs, reviews or issues (names only, for the dedupe count). */
  otherRepos: string[];
};
