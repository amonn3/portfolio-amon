"use client";
import { dict, type Locale } from "@/content/i18n";
import { fmt, timeAgo, useNow, useStats } from "./use-stats";

const KEYS = ["commits", "pullRequests", "reviews", "reposContributedTo"] as const;
const CELL_CLASS = ["pr-4", "border-l pl-4 md:pl-5", "pr-4 md:border-l md:pl-5", "border-l pl-4 md:pl-5"];

export function StatusLine({ locale }: { locale: Locale }) {
  const t = dict[locale].stats;
  const { data, error } = useStats();
  const now = useNow();
  const stale = data?.stale || (!!error && !!data);

  return (
    <p className="flex min-h-5 items-center gap-2 font-mono text-xs text-muted" aria-live="polite">
      {data ? (
        <>
          <span
            className={`live-dot relative inline-block size-1.5 rounded-full ${stale ? "text-warn" : "text-live"}`}
            style={{ background: "currentColor" }}
            aria-hidden
          />
          <span className={stale ? "text-warn" : ""}>
            {stale ? t.cached : t.live} · {t.updated} {timeAgo(data.updatedAt, now, locale)}
          </span>
        </>
      ) : error ? (
        <span>{t.offline}</span>
      ) : (
        <span className="skeleton inline-block h-3 w-40" aria-label={t.loading} />
      )}
    </p>
  );
}

export function LiveStats({ locale }: { locale: Locale }) {
  const t = dict[locale].stats;
  const { data, error, isLoading } = useStats();

  if (error && !data) {
    return (
      <div className="rounded-lg border border-line px-5 py-8 text-sm text-muted">
        {t.errorBefore}{" "}
        <a className="text-ink underline underline-offset-4" href="https://github.com/amonn3">
          GitHub
        </a>
        .
      </div>
    );
  }

  return (
    <div>
      <dl className="grid grid-cols-2 border-t border-line md:grid-cols-4">
        {KEYS.map((key, i) => (
          <div key={key} className={`border-b border-line py-5 ${CELL_CLASS[i]}`}>
            <dt className="text-xs uppercase tracking-[0.14em] text-muted">{t[key]}</dt>
            <dd className="mt-2 font-mono text-3xl font-medium tabular-nums tracking-tight sm:text-4xl">
              {isLoading || !data ? (
                <span className="skeleton inline-block h-9 w-20 align-middle" />
              ) : (
                fmt(data.totals[key], locale)
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 min-h-5 text-xs text-muted">
        {data ? (
          <>
            {t.sinceJoining(fmt(data.totals.contributionsAllTime, locale))}
            {data.totals.privateContributions > 0
              ? t.privateCounted(fmt(data.totals.privateContributions, locale))
              : t.privateIncluded}
          </>
        ) : null}
      </p>
    </div>
  );
}
