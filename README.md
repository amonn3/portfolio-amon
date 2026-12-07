<p align="center">
  <img src="docs/assets/preview.png" width="720" alt="Amon Lima's portfolio: hero with photo and live GitHub activity stats" />
</p>

<p align="center">
  <strong>A personal portfolio that reads its GitHub numbers live.</strong>
</p>

<p align="center">
  <a href="https://amonlima.me"><img src="https://img.shields.io/badge/open-portfolio-1d6b35?logo=vercel&logoColor=white" alt="Open the portfolio" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-4f7cff" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/Next.js-React-000000?logo=nextdotjs&logoColor=white" alt="Next.js and React" />
  <img src="https://img.shields.io/badge/GitHub-GraphQL-181717?logo=github&logoColor=white" alt="GitHub GraphQL API" />
</p>

---

This is the portfolio of **Amon Lima**, a senior full stack engineer in São Paulo. Besides the usual bio, experience and skills, it shows live contribution data from GitHub: commits, pull requests, code reviews, repositories contributed to, contribution highlights and the top public repositories.

The numbers come from the **GitHub GraphQL API** through a server-side route and refresh on their own every minute. Work in private repositories is counted in the totals but **never named**. The site is available in **English and Portuguese**, with a dark theme by default and a light theme toggle.

## Features

- **Live GitHub stats.** Commits, pull requests, code reviews and repositories contributed to, summed across the account's full history and refreshed every 60 seconds.
- **Contribution highlights.** Three large cards: contributions this year, the longest streak of consecutive days with contributions, and the most contributions in a single day.
- **Top public repositories.** The three public repositories with the most commits, with their primary language.
- **Profile README cards.** `/api/cards/stats`, `/api/cards/languages` and `/api/cards/streak` serve the same numbers as SVG cards, in light and dark, for the GitHub profile README. The streak card decides what "today" is in São Paulo time, not UTC, so evening contributions don't break the streak.
- **Private work stays private.** Private repositories are filtered out before anything is cached or returned; only aggregate counts remain.
- **Works when GitHub doesn't.** If GitHub is unreachable or rate-limited, the last good copy is served and the page shows a "cached" indicator.
- **English and Portuguese.** English at `/`, Portuguese at [`/pt`](https://amonlima.me/pt), both prerendered.
- **Dark and light themes.** Dark by default; the choice is saved in your browser and applied before the first paint.
- **Fast and accessible.** Lighthouse scores above 90 for performance and 100 for accessibility.

## Try it now

**[Open the portfolio →](https://amonlima.me)**

1. Check the **Activity** section: the dot next to "live" shows when the stats were last fetched.
2. Switch between **EN** and **PT** at the top of the page.
3. Use the sun/moon button to switch between the dark and light themes.

The public version follows `main` through Vercel's Git integration.

## How it works

```text
Browser ──► /api/github-stats ──► Runtime Cache ──► GitHub GraphQL
   ▲                │                   │
   │                │                   └── last good copy if GitHub fails
   └── polls every 60 s ◄── sanitized JSON (no private repo names)
```

The Next.js route handler is the only code that talks to GitHub. It splits the account's history into one-year windows, which is the most `contributionsCollection` accepts, sums them and drops every private repository before caching. The current year is refreshed every **5 minutes** and past years every **24 hours**, so normal traffic uses only a few GraphQL queries per hour.

The token needs only the **`read:user`** scope, lives in a server environment variable and never reaches the browser bundle.

For the data model, caching rules, privacy guarantees and API contract, see the [architecture notes](docs/ARCHITECTURE.md).

## Run locally

You need **Node.js 22 or later** and npm.

```bash
git clone https://github.com/amonn3/portfolio-amon.git
cd portfolio-amon
npm ci
cp .env.example .env.local
```

Create a GitHub token and save it as `GITHUB_TOKEN` in `.env.local`:

1. GitHub → **Settings → Developer settings → Personal access tokens → Tokens (classic)** → Generate new token.
2. Tick only **`read:user`**. Do not grant `repo`. Pick an expiry and plan to rotate it.
3. On your GitHub profile, enable **Contribution settings → Include private contributions on my profile** if you want private work counted.

Then start the app:

```bash
npm run dev
```

Open **http://localhost:3000**. Without a token the page still loads, and the stats sections show a friendly "unavailable" message. Set `GITHUB_LOGIN` to show a different account (it defaults to `amonn3`).

```bash
npm test              # unit tests with mocked GitHub responses
npm run typecheck     # TypeScript validation
npm run lint          # ESLint checks
npm run build         # production build
npm run start         # run the production build locally
```

## Deploy to Vercel

The production site is hosted on Vercel at **https://amonlima.me**; the old `portfolio-amon-nu.vercel.app` address still works. Every push to `main` is deployed to production through Vercel's Git integration, and other branches get preview deployments.

For your own deployment, import the repository at [vercel.com/new](https://vercel.com/new) and add the environment variables:

```bash
vercel env add GITHUB_TOKEN production
vercel env add GITHUB_TOKEN preview
vercel env add GITHUB_LOGIN production   # optional
```

Redeploy after changing a variable so the functions pick it up. Preview deployments are protected by Vercel Authentication by default. `.env*` files (except `.env.example`) and `.vercel/` are excluded from version control.

## Known limitations

- **Visible contributions only.** Totals count what the token's owner can see. With a `read:user` token, private contributions are included in the totals but not broken down by repository.
- **UTC year boundaries.** History is split into UTC calendar years, so contributions near midnight on 31 December can land in a different year than on the GitHub profile.
- **Repository caps.** GitHub returns at most 100 repositories per year for each contribution type.
- **Near-real-time, not real-time.** New contributions show up within about 5 minutes. Webhooks aren't used because they only fire for repositories you administer.
- **Two languages.** The site copy is available in English and Portuguese only.

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Data aggregation, privacy, caching, API contract and project layout |
| [Environment example](.env.example) | `GITHUB_TOKEN` and `GITHUB_LOGIN` |

## Contributing

[Issues](https://github.com/amonn3/portfolio-amon/issues) and pull requests are welcome. Don't include tokens, private repository names or other private data in issues, examples or screenshots.

Before submitting a change, run `npm test`, `npm run typecheck`, `npm run lint` and `npm run build`. Changes to the GitHub data layer should include a test with a mocked response. Keep unrelated changes in separate, focused commits.

## Author and license

Created by **[amonn3](https://github.com/amonn3)**.

**[MIT](LICENSE)**: you may use, modify and distribute the code, including commercially, as long as you keep the copyright and license notices. The software is provided without warranty.
