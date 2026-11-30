import type { RawWindow } from "@/lib/github/query";

export const PRIVATE_NAME = "example-private-org/internal-service";
export const PRIVATE_URL = "https://github.com/example-private-org/internal-service";

type Opts = { commits?: number; restricted?: number; days?: [string, number][]; extraCommitsOnPublic?: number };

/** A raw contributionsCollection response containing one public and one private repo. */
export function rawWindow(o: Opts = {}): RawWindow {
  const days = o.days ?? [["2026-11-29", 3], ["2026-11-30", 1]];
  return {
    user: {
      contributionsCollection: {
        totalCommitContributions: o.commits ?? 10,
        totalPullRequestContributions: 2,
        totalPullRequestReviewContributions: 3,
        totalIssueContributions: 1,
        restrictedContributionsCount: o.restricted ?? 5,
        contributionCalendar: {
          totalContributions: 21,
          weeks: [
            {
              contributionDays: days.map(([date, count]) => ({
                date,
                contributionCount: count,
                contributionLevel: count > 2 ? "SECOND_QUARTILE" : "FIRST_QUARTILE",
                color: "#40c463",
              })),
            },
          ],
        },
        commitContributionsByRepository: [
          {
            contributions: { totalCount: 7 + (o.extraCommitsOnPublic ?? 0) },
            repository: {
              nameWithOwner: "amonn3/public-app",
              url: "https://github.com/amonn3/public-app",
              isPrivate: false,
              primaryLanguage: { name: "TypeScript", color: "#3178c6" },
            },
          },
          {
            contributions: { totalCount: 40 },
            repository: {
              nameWithOwner: PRIVATE_NAME,
              url: PRIVATE_URL,
              isPrivate: true,
              primaryLanguage: { name: "Ruby", color: "#701516" },
            },
          },
          {
            contributions: { totalCount: 2 },
            repository: {
              nameWithOwner: "someone/oss-lib",
              url: "https://github.com/someone/oss-lib",
              isPrivate: false,
              primaryLanguage: null,
            },
          },
        ],
        pullRequestContributionsByRepository: [
          { repository: { nameWithOwner: "someone/oss-lib", isPrivate: false } },
          { repository: { nameWithOwner: "other/docs", isPrivate: false } },
          { repository: { nameWithOwner: PRIVATE_NAME, isPrivate: true } },
        ],
        pullRequestReviewContributionsByRepository: [
          { repository: { nameWithOwner: "example-private-org/another", isPrivate: true } },
        ],
        issueContributionsByRepository: [{ repository: null }],
      },
    },
  };
}

/** Wraps a GraphQL `data` payload in a fetch Response. */
export function graphqlResponse(data: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { "content-type": "application/json" },
    ...init,
  });
}

export function memoryStore() {
  const map = new Map<string, unknown>();
  return {
    map,
    get: async (k: string) => (map.has(k) ? structuredClone(map.get(k)) : null),
    set: async (k: string, v: unknown) => void map.set(k, structuredClone(v)),
  };
}
