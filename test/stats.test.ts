import { beforeEach, describe, expect, it, vi } from "vitest";
import { githubGraphQL } from "@/lib/github/client";
import type { RawWindow } from "@/lib/github/query";
import { sanitizeWindow } from "@/lib/github/sanitize";
import { getStats, StatsUnavailableError, type StatsDeps } from "@/lib/github/service";
import { yearWindows } from "@/lib/github/windows";
import { PRIVATE_NAME, PRIVATE_URL, graphqlResponse, memoryStore, rawWindow } from "./fixtures";

const NOW = new Date("2026-11-30T12:00:00Z");
const CREATED = "2025-06-15T10:00:00Z";

/** Deps backed by a mocked fetch, going through the real client and sanitizer. */
function makeDeps(fetchImpl: (q: string, v: Record<string, string>) => Response | Promise<Response>, now = NOW) {
  const store = memoryStore();
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const { query, variables } = JSON.parse(init.body as string);
    return fetchImpl(query, variables);
  });
  let clock = now;
  const deps: StatsDeps = {
    login: "amonn3",
    store,
    now: () => clock,
    fetchCreatedAt: async () =>
      (await githubGraphQL<{ user: { createdAt: string } }>("t", "createdAt", {}, fetchMock)).user.createdAt,
    fetchWindow: async (from, to) =>
      sanitizeWindow(await githubGraphQL<RawWindow>("t", "window", { from, to }, fetchMock), from, to),
  };
  return { deps, store, fetchMock, tick: (ms: number) => (clock = new Date(clock.getTime() + ms)) };
}

const happy = (q: string, v: Record<string, string>) =>
  q === "createdAt"
    ? graphqlResponse({ user: { createdAt: CREATED } })
    : graphqlResponse(rawWindow(v.from.startsWith("2026") ? {} : { days: [["2025-12-30", 4]], commits: 20 }));

describe("yearWindows", () => {
  it("splits history into calendar-year windows of at most one year", () => {
    const w = yearWindows(CREATED, NOW);
    expect(w.map((x) => x.year)).toEqual([2025, 2026]);
    expect(w[0]).toMatchObject({ from: "2025-06-15T10:00:00.000Z", to: "2025-12-31T23:59:59.000Z", current: false });
    expect(w[1]).toMatchObject({ from: "2026-01-01T00:00:00.000Z", to: NOW.toISOString(), current: true });
    for (const x of w) expect(new Date(x.to).getTime() - new Date(x.from).getTime()).toBeLessThanOrEqual(366 * 86_400_000);
  });
});

describe("sanitizeWindow", () => {
  it("drops private repositories entirely", () => {
    const s = sanitizeWindow(rawWindow(), "a", "b");
    const json = JSON.stringify(s);
    expect(json).not.toContain(PRIVATE_NAME);
    expect(json).not.toContain(PRIVATE_URL);
    expect(json).not.toContain("example-private-org");
    expect(s.commitRepos.map((r) => r.nameWithOwner)).toEqual(["amonn3/public-app", "someone/oss-lib"]);
  });
});

describe("getStats", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("sums windows, dedupes public repos and never exposes private ones", async () => {
    const { deps, store } = makeDeps(happy);
    const stats = await getStats(deps);

    expect(stats.totals).toEqual({
      commits: 30,
      pullRequests: 4,
      reviews: 6,
      issues: 2,
      contributionsAllTime: 42,
      reposContributedTo: 3, // public-app, oss-lib, other/docs — deduped across 2 windows
      privateContributions: 10,
    });
    expect(stats.topRepos).toEqual([
      { nameWithOwner: "amonn3/public-app", url: "https://github.com/amonn3/public-app", commits: 14, language: { name: "TypeScript", color: "#3178c6" } },
      { nameWithOwner: "someone/oss-lib", url: "https://github.com/someone/oss-lib", commits: 4 },
    ]);
    expect(stats.stale).toBe(false);
    expect(stats.updatedAt).toBe(NOW.toISOString());

    for (const blob of [JSON.stringify(stats), JSON.stringify([...store.map.values()])]) {
      expect(blob).not.toContain("example-private-org");
    }
  });

  it("builds a 12-month calendar starting on a Sunday and ending today", async () => {
    const { deps } = makeDeps(happy);
    const { calendar } = await getStats(deps);
    expect(new Date(calendar[0].date + "T00:00:00Z").getUTCDay()).toBe(0);
    expect(calendar.at(-1)!.date).toBe("2026-11-30");
    expect(calendar.length).toBeGreaterThanOrEqual(365);
    expect(calendar.length).toBeLessThanOrEqual(371);
    expect(calendar.find((d) => d.date === "2025-12-30")?.count).toBe(4);
    expect(calendar.find((d) => d.date === "2026-11-29")).toMatchObject({ count: 3, level: "SECOND_QUARTILE" });
  });

  it("returns only the top 3 public repos by commits", async () => {
    const { deps } = makeDeps((q) => {
      if (q === "createdAt") return graphqlResponse({ user: { createdAt: "2026-01-02T00:00:00Z" } });
      const raw = rawWindow();
      const repos = raw.user!.contributionsCollection.commitContributionsByRepository;
      for (let i = 1; i <= 5; i++)
        repos.push({ contributions: { totalCount: i }, repository: { nameWithOwner: `amonn3/r${i}`, url: "u", isPrivate: false, primaryLanguage: null } });
      return graphqlResponse(raw);
    });
    const { topRepos } = await getStats(deps);
    expect(topRepos.map((r) => r.nameWithOwner)).toEqual(["amonn3/public-app", "amonn3/r5", "amonn3/r4"]);
  });

  it("serves the current year from cache for 5 minutes and past years for 24 hours", async () => {
    const { deps, fetchMock, tick } = makeDeps(happy);
    await getStats(deps);
    expect(fetchMock).toHaveBeenCalledTimes(3); // createdAt + 2 windows

    tick(4 * 60_000);
    await getStats(deps);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    tick(2 * 60_000); // 6 min: only the current year refetches
    await getStats(deps);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(JSON.parse(fetchMock.mock.calls[3][1].body as string).variables.from).toBe("2026-01-01T00:00:00.000Z");
  });

  it("falls back to the last good cached payload when GitHub rate-limits", async () => {
    const { deps, tick } = makeDeps(happy);
    const good = await getStats(deps);

    tick(10 * 60_000);
    deps.fetchWindow = async () =>
      sanitizeWindow(
        await githubGraphQL<RawWindow>("t", "w", {}, async () =>
          new Response(JSON.stringify({ errors: [{ type: "RATE_LIMITED" }] })),
        ),
        "",
        "",
      );
    const stale = await getStats(deps);

    expect(stale.stale).toBe(true);
    expect(stale.updatedAt).toBe(good.updatedAt);
    expect(stale.totals).toEqual(good.totals);
  });

  it("falls back to cache when GitHub is unreachable", async () => {
    const { deps, tick } = makeDeps(happy);
    await getStats(deps);
    tick(48 * 3_600_000);
    deps.fetchCreatedAt = deps.fetchWindow = async () => {
      throw new TypeError("fetch failed");
    };
    expect((await getStats(deps)).stale).toBe(true);
  });

  it("throws StatsUnavailableError when GitHub fails and nothing is cached", async () => {
    const { deps } = makeDeps(() => new Response("{}", { status: 429 }));
    const err = await getStats(deps).catch((e) => e);
    expect(err).toBeInstanceOf(StatsUnavailableError);
    expect(err.causeKind).toBe("rate_limited");
  });

  it("survives a broken cache store by fetching live", async () => {
    const { deps } = makeDeps(happy);
    deps.store = { get: async () => { throw new Error("down"); }, set: async () => { throw new Error("down"); } };
    expect((await getStats(deps)).totals.commits).toBe(30);
  });
});
