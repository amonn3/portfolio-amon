import { afterEach, describe, expect, it, vi } from "vitest";
import { aggregate } from "@/lib/github/aggregate";
import type { Stats, WindowSummary } from "@/lib/github/types";
import { formatRange, languagesCard, parseTheme, statsCard, streakCard } from "@/lib/cards/svg";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@vercel/functions", () => {
  const map = new Map<string, unknown>();
  return {
    metric: () => {},
    getCache: () => ({ get: async (k: string) => map.get(k) ?? null, set: async (k: string, v: unknown) => void map.set(k, v) }),
  };
});

const TOKEN = "ghp_CARDS_TEST_TOKEN";

function window(repos: WindowSummary["commitRepos"]): WindowSummary {
  return {
    from: "2026-01-01T00:00:00Z",
    to: "2026-12-31T23:59:59Z",
    totals: { commits: 10, pullRequests: 2, reviews: 3, issues: 1, restricted: 0, contributions: 1234 },
    days: [],
    commitRepos: repos,
    otherRepos: [],
  };
}

const repo = (name: string, commits: number, lang?: string, color = "#3178c6") => ({
  nameWithOwner: `amonn3/${name}`,
  url: `https://github.com/amonn3/${name}`,
  commits,
  ...(lang ? { language: { name: lang, color } } : {}),
});

function stats(repos: WindowSummary["commitRepos"]): Stats {
  return aggregate("amonn3", [window(repos)], new Date("2026-11-30T12:00:00Z"), {
    updatedAt: "2026-11-30T12:00:00Z",
    stale: false,
  });
}

describe("languages aggregate", () => {
  it("sums commits per language across public repos and skips repos without one", () => {
    const s = stats([repo("a", 30, "TypeScript"), repo("b", 10, "Ruby", "#701516"), repo("c", 5, "TypeScript"), repo("d", 50)]);
    expect(s.languages).toEqual([
      { name: "TypeScript", color: "#3178c6", commits: 35 },
      { name: "Ruby", color: "#701516", commits: 10 },
    ]);
  });
});

describe("formatRange", () => {
  it("drops the year inside the current year", () => {
    expect(formatRange("2026-11-30", "2026-12-06", 2026)).toBe("Nov 30 – Dec 6");
  });

  it("shows years when the range crosses one or is in the past", () => {
    expect(formatRange("2025-12-31", "2026-01-01", 2026)).toBe("Dec 31, 2025 – Jan 1, 2026");
    expect(formatRange("2025-03-01", "2025-03-04", 2026)).toBe("Mar 1, 2025 – Mar 4, 2025");
  });

  it("collapses a one-day range to one date", () => {
    expect(formatRange("2026-12-06", "2026-12-06", 2026)).toBe("Dec 6");
  });
});

describe("SVG cards", () => {
  it("renders totals in English with thousands separators", () => {
    const svg = statsCard(stats([]), "light");
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain("Total contributions");
    expect(svg).toContain("1,234");
    expect(svg).toContain("Code reviews");
  });

  it("uses the dark palette only when asked", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("anything")).toBe("light");
    expect(parseTheme(null)).toBe("light");
    expect(statsCard(stats([]), "dark")).toContain("#a371f7");
    expect(statsCard(stats([]), "light")).toContain("#8250df");
  });

  it("escapes language names and rejects unsafe colors", () => {
    const svg = languagesCard(stats([repo("x", 3, "<script>", "red;}</style>")]), "light");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).not.toContain("red;}");
  });

  it("shows percentages and marks tiny shares as <1%", () => {
    const svg = languagesCard(stats([repo("a", 995, "TypeScript"), repo("b", 5, "Go", "#00add8")]), "light");
    expect(svg).toContain("100%");
    expect(svg).toContain("&lt;1%");
  });

  it("renders the streak card with both streaks and their dates", () => {
    const s = stats([]);
    s.highlights.currentStreak = { days: 7, start: "2026-11-30", end: "2026-12-06" };
    s.highlights.longestStreak = { days: 9, start: "2025-12-28", end: "2026-01-05" };
    const svg = streakCard(s, "dark");
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain("Current streak");
    expect(svg).toContain(">7<");
    expect(svg).toContain("Nov 30 – Dec 6");
    expect(svg).toContain("Dec 28, 2025 – Jan 5, 2026");
    expect(svg).toContain("1,234");
    expect(svg).toContain("#a371f7");
  });

  it("says so when there is no active streak", () => {
    const svg = streakCard(stats([]), "light");
    expect(svg).toContain(">0<");
    expect(svg).toContain("no active streak");
  });

  it("handles an account with no public commits", () => {
    expect(languagesCard(stats([]), "light")).toContain("No public commits yet.");
  });
});

describe("GET /api/cards/*", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("answers 200 with a placeholder card and no-cache when GitHub is down", async () => {
    vi.stubEnv("GITHUB_TOKEN", TOKEN);
    vi.stubGlobal("fetch", async () => new Response("rate limited body", { status: 429 }));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await import("@/app/api/cards/stats/route");
    const res = await GET(new Request("https://example.test/api/cards/stats?login=someone-else"));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-cache, max-age=0");
    expect(await res.text()).toContain("temporarily unavailable");
    expect(log.mock.calls.flat().join(" ")).not.toContain(TOKEN);
  });

  it("serves SVG with cache headers and no private data", async () => {
    vi.stubEnv("GITHUB_TOKEN", TOKEN);
    const { graphqlResponse, rawWindow, PRIVATE_NAME } = await import("./fixtures");
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit) =>
      String(init.body).includes("createdAt")
        ? graphqlResponse({ user: { createdAt: "2026-02-01T00:00:00Z" } })
        : graphqlResponse(rawWindow()),
    );
    const { GET } = await import("@/app/api/cards/languages/route");
    const res = await GET(new Request("https://example.test/api/cards/languages?theme=dark"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("cache-control")).toContain("max-age=1800");
    const text = await res.text();
    expect(text).toContain("TypeScript");
    expect(text).not.toContain("Ruby"); // only the private repo is Ruby
    expect(text).not.toContain(PRIVATE_NAME);
    expect(text).toContain("#a371f7");
  });

  it("serves the streak card", async () => {
    vi.stubEnv("GITHUB_TOKEN", TOKEN);
    const { graphqlResponse, rawWindow } = await import("./fixtures");
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit) =>
      String(init.body).includes("createdAt")
        ? graphqlResponse({ user: { createdAt: "2026-02-01T00:00:00Z" } })
        : graphqlResponse(rawWindow()),
    );
    const { GET } = await import("@/app/api/cards/streak/route");
    const res = await GET(new Request("https://example.test/api/cards/streak"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("image/svg+xml");
    expect(res.headers.get("cache-control")).toContain("max-age=1800");
    expect(await res.text()).toContain("Current streak");
  });
});
