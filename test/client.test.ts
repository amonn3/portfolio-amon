import { describe, expect, it, vi } from "vitest";
import { GitHubError, githubGraphQL } from "@/lib/github/client";

const TOKEN = "ghp_TEST_TOKEN_should_never_leak";

describe("githubGraphQL", () => {
  it("sends the token only in the Authorization header", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: { ok: 1 } })));
    await githubGraphQL(TOKEN, "query { viewer { login } }", {}, fetchImpl);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/graphql");
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(init.body).not.toContain(TOKEN);
  });

  it.each([
    ["HTTP 403 with exhausted quota", new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0" } })],
    ["HTTP 429", new Response("{}", { status: 429 })],
    ["GraphQL RATE_LIMITED error", new Response(JSON.stringify({ errors: [{ type: "RATE_LIMITED", message: "x" }] }))],
  ])("classifies %s as rate_limited", async (_label, response) => {
    const err = await githubGraphQL<never>(TOKEN, "q", {}, async () => response).catch((e: GitHubError) => e);
    expect(err).toBeInstanceOf(GitHubError);
    expect(err.kind).toBe("rate_limited");
  });

  it("never puts the token or response body in error messages", async () => {
    const body = JSON.stringify({ errors: [{ type: "FORBIDDEN", message: "secret detail" }] });
    const err = await githubGraphQL<never>(TOKEN, "q", {}, async () => new Response(body)).catch((e: GitHubError) => e);
    expect(err.message).not.toContain(TOKEN);
    expect(err.message).not.toContain("secret detail");
  });

  it("wraps network failures", async () => {
    const err = await githubGraphQL<never>(TOKEN, "q", {}, async () => {
      throw new TypeError("fetch failed");
    }).catch((e: GitHubError) => e);
    expect(err.kind).toBe("network");
  });
});
