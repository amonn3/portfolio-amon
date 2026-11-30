# Amon Lima: live GitHub stats portfolio

A single-page portfolio that shows live GitHub contribution data for `amonn3`: commits, pull requests, reviews, repos contributed to, a 12-month heatmap and the top public repositories. Built with Next.js 16 (App Router), TypeScript and Tailwind CSS 4, and deployed on Vercel.

```
Browser ──GET /api/github-stats (polls every 60 s)──▶ Route handler ──▶ cache ──▶ GitHub GraphQL
```

The route handler is the only code that talks to GitHub. The token is read at request time on the server (`src/lib/github/server.ts` imports `server-only`), so it never reaches the client bundle.

## Language and theme

- **English** is served at `/` and **Portuguese (pt-BR)** at `/pt`. Both pages are prerendered statically, and the EN/PT switch at the top is a plain link. All copy lives in `src/content/i18n.ts`, where the PT dictionary is type-checked against the EN one, so a missing key fails the build.
- **Dark is the default theme**, whatever the OS setting. The toggle saves `light`/`dark` in `localStorage`, and a tiny inline script in `<head>` (`src/components/theme-script.ts`) applies it before first paint, so the page never flashes the wrong theme.

## Setup

```bash
npm install
cp .env.example .env.local   # then fill in GITHUB_TOKEN
npm run dev                  # http://localhost:3000
```

| Variable       | Required | Description |
| -------------- | -------- | ----------- |
| `GITHUB_TOKEN` | yes      | Personal access token with the **`read:user` scope only**. Do not grant `repo`. |
| `GITHUB_LOGIN` | no       | Login to show. Defaults to `amonn3`. |

### Creating the token

1. GitHub → Settings → Developer settings → Personal access tokens → **Tokens (classic)** → Generate new token.
2. Tick only **`read:user`**. Pick an expiry and put a reminder in your calendar to rotate it.
3. On your profile, enable **Contribution settings → Include private contributions on my profile**. Private work then shows up as aggregate counts only.

Commands: `npm test` (Vitest), `npm run typecheck`, `npm run lint`, `npm run build`.

## How the data is assembled

`contributionsCollection` accepts at most a one-year window, so the service:

1. Fetches `user.createdAt` once.
2. Splits the history into **calendar-year windows (UTC)**. The first window starts at `createdAt` and the last one ends now. Calendar years match the year selector on the GitHub profile, which makes totals easy to check.
3. Sums the totals, dedupes repositories across windows by `nameWithOwner`, and builds the last 12 months of the calendar from the last two windows, so no extra query is needed.

`reposContributedTo` counts distinct **public** repos with commits, PRs, reviews or issues. `topRepos` ranks public repos by commit count.

### Privacy

`src/lib/github/sanitize.ts` is the privacy boundary. Every repository whose `isPrivate` isn't `false` is dropped there, *before* anything is cached, aggregated or returned. Private work survives only as numbers: `restrictedContributionsCount` becomes `totals.privateContributions` and is also folded into the calendar and `contributionsAllTime`. Logs contain only an error category (such as `rate_limited` or `http`), never the token or a GitHub response body. The tests assert all of this using a fake private repo.

### Why the totals may differ slightly from the profile

- **Commits, PRs, reviews and issues** count the contributions the token's owner can see. When the token belongs to the profile owner (the normal setup), private work is folded directly into these totals and `restrictedContributionsCount` comes back as `0`. Private repo names are still filtered out by `sanitize.ts`. Only when the viewer can't see private work is it reported as `restrictedContributionsCount`, which GitHub doesn't break down by type; the page then shows it separately as "including N in private repositories".
- **`contributionsAllTime`** is the sum of each year's `contributionCalendar.totalContributions`, so it matches the yearly figures on the profile, private work included.
- Window boundaries are UTC, while the profile uses your local time zone, so contributions near midnight on 31 Dec can land in a different year.
- `*ByRepository` lists are capped at 100 repos per year by GitHub.

## Caching

The handoff suggested `fetch` revalidation or `unstable_cache`. Neither can report *"GitHub failed, here is the old copy"*, which the `stale` flag needs. So the service (`src/lib/github/service.ts`) runs a small stale-on-error cache on top of **Vercel Runtime Cache** (`getCache()` from `@vercel/functions`). That cache is shared across function instances in a region, and outside Vercel it falls back to memory automatically.

| Entry              | Fresh for | Kept as fallback |
| ------------------ | --------- | ---------------- |
| `createdAt`        | 7 days    | +30 days |
| Current-year window| 5 min     | +30 days |
| Past-year windows  | 24 h      | +30 days |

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
    privateContributions: number; // added: aggregate restricted count
  };
  calendar: { date: string; count: number; color: string; level: ContributionLevel }[]; // last 12 months, starts on a Sunday
  topRepos: { nameWithOwner: string; url: string; commits: number; language?: { name: string; color: string } }[]; // top 3
};
```

There are two additions to the original contract. `privateContributions` is the aggregate private count. `calendar[].level` is GitHub's `contributionLevel`, which lets the heatmap use theme-aware colours instead of GitHub's light-only `color`.

## Deploying to Vercel

```bash
npm i -g vercel@latest
vercel link                                   # or import the repo at vercel.com/new
vercel env add GITHUB_TOKEN production        # paste the token when prompted
vercel env add GITHUB_TOKEN preview
vercel env add GITHUB_LOGIN production        # optional (defaults to amonn3)
vercel deploy                                 # preview
vercel deploy --prod                          # production
```

After changing an env var, redeploy so the functions pick it up. Preview deployments are protected by Vercel Authentication by default. For the GitHub Developer Program registration, use the **production** URL.

### Verifying the token isn't bundled

```bash
GITHUB_TOKEN=ghp_SENTINEL npm run build
grep -rl 'ghp_SENTINEL\|GITHUB_TOKEN' .next/static && echo LEAK || echo clean
```

## Project layout

```
src/app/api/github-stats/route.ts   route handler (503 + safe logging on failure)
src/lib/github/client.ts            GraphQL client, error classification
src/lib/github/query.ts             queries and raw response types
src/lib/github/sanitize.ts          privacy boundary
src/lib/github/windows.ts           calendar-year windows
src/lib/github/aggregate.ts         totals, dedupe, 12-month calendar
src/lib/github/service.ts           stale-on-error cache
src/lib/github/server.ts            production wiring (env, Runtime Cache, metrics)
src/components/*                    live client sections (SWR, 60 s polling)
src/content/profile.ts              bio, experience, skills
test/*                              Vitest suites with mocked GitHub responses
```
