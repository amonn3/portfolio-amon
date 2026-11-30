import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@vercel/functions", () => {
  const map = new Map<string, unknown>();
  return {
    metric: () => {},
    getCache: () => ({ get: async (k: string) => map.get(k) ?? null, set: async (k: string, v: unknown) => void map.set(k, v) }),
  };
});

const TOKEN = "ghp_ROUTE_TEST_TOKEN";

describe("GET /api/github-stats", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns 503 with a friendly message and logs no secrets when unavailable", async () => {
    vi.stubEnv("GITHUB_TOKEN", TOKEN);
    vi.stubGlobal("fetch", async () => new Response("rate limited body", { status: 429 }));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { GET } = await import("@/app/api/github-stats/route");

    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable", message: "GitHub stats are temporarily unavailable." });
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).toContain("rate_limited");
    expect(logged).not.toContain(TOKEN);
    expect(logged).not.toContain("rate limited body");
  });

  it("returns the contract with cache headers and no private data", async () => {
    vi.stubEnv("GITHUB_TOKEN", TOKEN);
    const { graphqlResponse, rawWindow } = await import("./fixtures");
    vi.stubGlobal("fetch", async (_u: string, init: RequestInit) =>
      String(init.body).includes("createdAt")
        ? graphqlResponse({ user: { createdAt: "2026-02-01T00:00:00Z" } })
        : graphqlResponse(rawWindow()),
    );
    const { GET } = await import("@/app/api/github-stats/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, s-maxage=300, stale-while-revalidate=600");
    const text = await res.text();
    expect(text).not.toContain("example-private-org");
    expect(text).not.toContain(TOKEN);
    expect(JSON.parse(text)).toMatchObject({ login: "amonn3", stale: false, totals: { commits: 10 } });
  });
});
