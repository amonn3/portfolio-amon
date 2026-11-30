import "server-only";
import { getCache, metric } from "@vercel/functions";
import { GitHubError, githubGraphQL } from "./client";
import { CREATED_AT_QUERY, WINDOW_QUERY, type RawCreatedAt, type RawWindow } from "./query";
import { sanitizeWindow } from "./sanitize";
import { getStats } from "./service";

export function githubLogin() {
  return process.env.GITHUB_LOGIN?.trim() || "amonn3";
}

function token() {
  const t = process.env.GITHUB_TOKEN?.trim();
  if (!t) throw new GitHubError("GITHUB_TOKEN is not configured", "config");
  return t;
}

const store = getCache({ namespace: "github-stats" });

/** Production wiring: env token, Vercel Runtime Cache, custom metrics. */
export function loadStats() {
  const login = githubLogin();
  return getStats({
    login,
    store,
    fetchCreatedAt: async () => {
      const data = await githubGraphQL<RawCreatedAt>(token(), CREATED_AT_QUERY, { login });
      if (!data.user) throw new GitHubError("User not found", "not_found");
      return data.user.createdAt;
    },
    fetchWindow: async (from, to) => {
      const data = await githubGraphQL<RawWindow>(token(), WINDOW_QUERY, { login, from, to });
      return sanitizeWindow(data, from, to);
    },
    onEvent: (e) => {
      metric("github_stats.cache", 1, { window: e.key, outcome: e.outcome });
      if (e.ms !== undefined) metric("github_stats.fetch_ms", e.ms, { window: e.key });
    },
  });
}
