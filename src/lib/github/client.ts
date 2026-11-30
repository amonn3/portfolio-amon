export class GitHubError extends Error {
  constructor(
    message: string,
    readonly kind: "rate_limited" | "http" | "graphql" | "network" | "not_found" | "config",
    readonly status?: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

export type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

const ENDPOINT = "https://api.github.com/graphql";

/**
 * Minimal GraphQL client. Error messages deliberately never include the
 * token or the response body, so they are safe to log.
 */
export async function githubGraphQL<T>(
  token: string,
  query: string,
  variables: Record<string, unknown>,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 10_000,
): Promise<T> {
  let res: Response;
  try {
    res = await fetchImpl(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "live-github-stats-portfolio",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new GitHubError("GitHub request failed", "network");
  }

  const remaining = res.headers.get("x-ratelimit-remaining");
  if (res.status === 429 || (res.status === 403 && remaining === "0")) {
    throw new GitHubError("GitHub rate limit exceeded", "rate_limited", res.status);
  }
  if (!res.ok) {
    throw new GitHubError(`GitHub responded ${res.status}`, "http", res.status);
  }

  let body: { data?: T; errors?: { type?: string }[] };
  try {
    body = await res.json();
  } catch {
    throw new GitHubError("GitHub returned invalid JSON", "http", res.status);
  }

  if (body.errors?.length) {
    if (body.errors.some((e) => e.type === "RATE_LIMITED")) {
      throw new GitHubError("GitHub rate limit exceeded", "rate_limited", res.status);
    }
    const types = [...new Set(body.errors.map((e) => e.type ?? "UNKNOWN"))].join(",");
    throw new GitHubError(`GitHub GraphQL error (${types})`, "graphql", res.status);
  }
  if (!body.data) {
    throw new GitHubError("GitHub returned no data", "graphql", res.status);
  }
  return body.data;
}
