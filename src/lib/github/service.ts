import { aggregate } from "./aggregate";
import { GitHubError } from "./client";
import type { Stats, WindowSummary } from "./types";
import { yearWindows } from "./windows";

/** Subset of Vercel's RuntimeCache that the service needs (easy to fake in tests). */
export type CacheStore = {
  get(key: string): Promise<unknown | null>;
  set(key: string, value: unknown, options?: { ttl?: number; tags?: string[] }): Promise<void>;
};

export type StatsDeps = {
  login: string;
  store: CacheStore;
  fetchCreatedAt: () => Promise<string>;
  fetchWindow: (from: string, to: string) => Promise<WindowSummary>;
  now?: () => Date;
  onEvent?: (event: CacheEvent) => void;
};

export type CacheEvent = {
  key: "createdAt" | "currentYear" | "pastYear";
  outcome: "hit" | "miss" | "stale_fallback" | "error";
  ms?: number;
};

export const FRESH_SECONDS = {
  createdAt: 7 * 86_400,
  currentYear: 5 * 60,
  pastYear: 24 * 60 * 60,
} as const;

/** How long entries stay in the store as a stale fallback after their fresh period. */
const RETAIN_SECONDS = 30 * 86_400;
const KEY_VERSION = "v1";

type Entry<T> = { value: T; fetchedAt: string };
type Loaded<T> = Entry<T> & { stale: boolean };

export class StatsUnavailableError extends Error {
  constructor(readonly causeKind: string) {
    super("GitHub stats unavailable and no cached copy exists");
    this.name = "StatsUnavailableError";
  }
}

const inflight = new Map<string, Promise<unknown>>();

function isEntry<T>(v: unknown): v is Entry<T> {
  return !!v && typeof v === "object" && "value" in v && "fetchedAt" in v;
}

async function safeGet(store: CacheStore, key: string) {
  try {
    return await store.get(key);
  } catch {
    return null; // cache outage must not take the page down
  }
}

/**
 * Stale-while-error cache: serve fresh entries from the store, refetch when
 * an entry is older than `freshSeconds`, and fall back to the old entry
 * (flagged stale) when GitHub fails.
 */
async function cached<T>(
  deps: StatsDeps,
  key: string,
  kind: CacheEvent["key"],
  freshSeconds: number,
  load: () => Promise<T>,
): Promise<Loaded<T>> {
  const now = (deps.now ?? (() => new Date()))();
  const raw = await safeGet(deps.store, key);
  const entry = isEntry<T>(raw) ? raw : null;

  if (entry && now.getTime() - new Date(entry.fetchedAt).getTime() < freshSeconds * 1000) {
    deps.onEvent?.({ key: kind, outcome: "hit" });
    return { ...entry, stale: false };
  }

  const started = Date.now();
  try {
    let p = inflight.get(key) as Promise<T> | undefined;
    if (!p) {
      p = load();
      inflight.set(key, p);
      p.finally(() => inflight.delete(key)).catch(() => {});
    }
    const value = await p;
    const fresh: Entry<T> = { value, fetchedAt: now.toISOString() };
    await deps.store
      .set(key, fresh, { ttl: freshSeconds + RETAIN_SECONDS, tags: ["github-stats"] })
      .catch(() => {});
    deps.onEvent?.({ key: kind, outcome: "miss", ms: Date.now() - started });
    return { ...fresh, stale: false };
  } catch (err) {
    if (entry) {
      deps.onEvent?.({ key: kind, outcome: "stale_fallback", ms: Date.now() - started });
      return { ...entry, stale: true };
    }
    deps.onEvent?.({ key: kind, outcome: "error", ms: Date.now() - started });
    throw new StatsUnavailableError(err instanceof GitHubError ? err.kind : "unknown");
  }
}

export async function getStats(deps: StatsDeps): Promise<Stats> {
  const now = (deps.now ?? (() => new Date()))();
  const prefix = `${KEY_VERSION}:${deps.login.toLowerCase()}`;

  const created = await cached(deps, `${prefix}:createdAt`, "createdAt", FRESH_SECONDS.createdAt, deps.fetchCreatedAt);

  const windows = yearWindows(created.value, now);
  const loaded = await Promise.all(
    windows.map((w) =>
      cached(
        deps,
        `${prefix}:year:${w.year}`,
        w.current ? "currentYear" : "pastYear",
        w.current ? FRESH_SECONDS.currentYear : FRESH_SECONDS.pastYear,
        () => deps.fetchWindow(w.from, w.to),
      ),
    ),
  );

  const current = loaded[loaded.length - 1];
  return aggregate(
    deps.login,
    loaded.map((l) => l.value),
    now,
    {
      updatedAt: current.fetchedAt,
      stale: created.stale || loaded.some((l) => l.stale),
    },
  );
}
