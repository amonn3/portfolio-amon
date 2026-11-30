# Architecture

How the portfolio collects, caches and serves GitHub data. For setup and deployment, see the [README](../README.md).

```text
Browser ──GET /api/github-stats (polls every 60 s)──► Route handler ──► Runtime Cache ──► GitHub GraphQL
```

The route handler is the only code that talks to GitHub. The token is read at request time on the server (`src/lib/github/server.ts` imports `server-only`), so it never reaches the client bundle.

## How the data is assembled

`contributionsCollection` accepts at most a one-year window, so the service:

1. Fetches `user.createdAt` once.
2. Splits the history into **calendar-year windows (UTC)**. The first window starts at `createdAt` and the last one ends now. Calendar years match the year selector on the GitHub profile, which makes totals easy to check.
3. Sums the totals and dedupes repositories across windows by `nameWithOwner`.
4. Merges the daily calendars of every window (deduped by date) to compute the highlights, so no extra query is needed:
   - **This year:** the sum of the current UTC calendar year's days.
   - **Longest streak:** the longest run of consecutive dates with at least one contribution, across the full history. A missing date or a zero day breaks the run, and a run can cross a year boundary.
   - **Best day:** the single date with the most contributions.
   - Ties keep the earliest streak or day.

`reposContributedTo` counts distinct **public** repos with commits, PRs, reviews or issues. `topRepos` ranks public repos by commit count.

## Privacy

`src/lib/github/sanitize.ts` is the privacy boundary. Every repository whose `isPrivate` isn't `false` is dropped there, *before* anything is cached, aggregated or returned. Private work survives only as numbers: `restrictedContributionsCount` becomes `totals.privateContributions` and is also folded into the daily counts, the highlights and `contributionsAllTime`. Logs contain only an error category (such as `rate_limited` or `http`), never the token or a GitHub response body. The tests assert all of this using a fake private repo.

### Why the totals may differ slightly from the profile

- **Commits, PRs, reviews and issues** count the contributions the token's owner can see. When the token belongs to the profile owner (the normal setup), private work is folded directly into these totals and `restrictedContributionsCount` comes back as `0`. Private repo names are still filtered out by `sanitize.ts`. Only when the viewer can't see private work is it reported as `restrictedContributionsCount`, which GitHub doesn't break down by type; the page then shows it separately as "including N in private repositories".
- **`contributionsAllTime`** is the sum of each year's `contributionCalendar.totalContributions`, so it matches the yearly figures on the profile, private work included.
- Window boundaries are UTC, while the profile uses your local time zone, so contributions near midnight on 31 Dec can land in a different year.
- `*ByRepository` lists are capped at 100 repos per year by GitHub.

## Caching

Next.js `fetch` revalidation and `unstable_cache` can't report *"GitHub failed, here is the old copy"*, which the `stale` flag needs. So the service (`src/lib/github/service.ts`) runs a small stale-on-error cache on top of **Vercel Runtime Cache** (`getCache()` from `@vercel/functions`). That cache is shared across function instances in a region, and outside Vercel it falls back to memory automatically.

| Entry               | Fresh for | Kept as fallback |
| ------------------- | --------- | ---------------- |
| `createdAt`         | 7 days    | +30 days         |
| Current-year window | 5 min     | +30 days         |
| Past-year windows   | 24 h      | +30 days         |

- When an entry is still fresh, it is served from the cache and GitHub isn't called.
- When it has expired, the service refetches it. Concurrent requests on the same instance share one in-flight fetch.
- If the refetch fails (rate limit, network error, 5xx), the old entry is served and the response gets `stale: true`. `updatedAt` is the time the current-year window was last fetched successfully.
- If the refetch fails and nothing is cached, the route returns `503 {"error":"unavailable"}` and the UI shows a friendly message.

A steady state costs about one GraphQL query every 5 minutes, plus one per past year per day, which is far below the limit of 5,000 points per hour. The route sends `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` (`s-maxage=60` while stale), so the CDN absorbs most polling traffic. Webhooks can't replace this, because they only fire for repos you administer.

The function also emits `github_stats.cache` and `github_stats.fetch_ms` custom metrics. These do nothing unless Observability Plus is enabled.

## API: `GET /api/github-stats`

```ts
type Stats = {
  login: string;
  updatedAt: string;            // ISO
  stale: boolean;
  totals: {
    commits: number; pullRequests: number; reviews: number; issues: number;
    contributionsAllTime: number;
    reposContributedTo: number;   // public only, deduped
    privateContributions: number; // aggregate restricted count
  };
  highlights: {
    thisYear: { year: number; contributions: number };
    longestStreak: { days: number; start: string | null; end: string | null }; // all time, YYYY-MM-DD
    bestDay: { date: string | null; count: number };                           // all time
  };
  topRepos: { nameWithOwner: string; url: string; commits: number; language?: { name: string; color: string } }[]; // top 3
  languages: { name: string; color: string; commits: number }[]; // commits per primary language, public repos only
};
```

Dates are GitHub's calendar dates. `start`, `end` and `date` are `null` when the account has no contributions yet.

## README cards: `GET /api/cards/stats` and `GET /api/cards/languages`

SVG cards for the GitHub profile README, drawn from the same `loadStats()` data and cache as the JSON API, so they add no GraphQL queries.

- `stats`: all-time contributions, commits, pull requests, code reviews and repositories contributed to (495×195).
- `languages`: share of commits per primary language in public repositories (495×140).
- `?theme=dark` uses the dark palette; anything else gets the light one. Backgrounds are transparent, so the README switches between them with `<picture>` and `prefers-color-scheme`.
- Fresh cards send `Cache-Control: public, max-age=1800`, which GitHub's camo image proxy honours. When GitHub is unreachable and no cached copy exists, the route still answers `200` with a placeholder card and `no-cache`, because camo shows a broken image for any error status.
- Language names are XML-escaped and colors must be `#rgb` or `#rrggbb`, so nothing from GitHub can inject markup into the SVG.

## Language and theme

- **English** is served at `/` and **Portuguese (pt-BR)** at `/pt`. Both pages are prerendered statically, and the EN/PT switch is a plain link. All copy lives in `src/content/i18n.ts`, where the PT dictionary is type-checked against the EN one, so a missing key fails the build.
- **Dark is the default theme**, whatever the OS setting. The toggle saves `light`/`dark` in `localStorage`, and a tiny inline script in `<head>` (`src/components/theme-script.ts`) applies it before first paint, so the page never flashes the wrong theme.

## Verifying the token isn't bundled

```bash
GITHUB_TOKEN=ghp_SENTINEL npm run build
grep -rl 'ghp_SENTINEL\|GITHUB_TOKEN' .next/static && echo LEAK || echo clean
```

## Project layout

```text
src/app/page.tsx, src/app/pt/page.tsx  English and Portuguese pages
src/app/api/github-stats/route.ts      route handler (503 + safe logging on failure)
src/lib/github/client.ts               GraphQL client, error classification
src/lib/github/query.ts                queries and raw response types
src/lib/github/sanitize.ts             privacy boundary
src/lib/github/windows.ts              calendar-year windows
src/lib/github/aggregate.ts            totals, dedupe, contribution highlights
src/lib/github/service.ts              stale-on-error cache
src/lib/github/server.ts               production wiring (env, Runtime Cache, metrics)
src/components/*                       page sections; live ones poll via SWR every 60 s
src/content/i18n.ts                    all copy (EN + PT): bio, experience, skills, UI strings
test/*                                 Vitest suites with mocked GitHub responses
```
