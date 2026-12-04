"use client";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import { fmt, useStats } from "./use-stats";

export function TopRepos({ locale }: { locale: Locale }) {
  const t = dict[locale].repos;
  const { data, error } = useStats();

  if (error && !data) return <p className="text-sm text-muted">{t.unavailable}</p>;
  if (data && data.topRepos.length === 0) return <p className="text-sm text-muted">{t.empty}</p>;

  const max = data ? Math.max(...data.topRepos.map((r) => r.commits), 1) : 1;

  return (
    <ol className="divide-y divide-line border-y border-line">
      {data
        ? data.topRepos.map((r, i) => (
            <li key={r.nameWithOwner}>
              <a
                href={r.url}
                className="group grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 py-3.5 outline-offset-4 pointer-coarse:min-h-14 sm:grid-cols-[2rem_1fr_9rem_6.5rem]"
              >
                <span className="font-mono text-xs text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  <span className="block font-mono text-sm [overflow-wrap:anywhere] group-hover:underline group-hover:underline-offset-4 sm:truncate">
                    {r.nameWithOwner}
                  </span>
                  {r.language ? (
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <span className="inline-block size-2 rounded-full" style={{ background: r.language.color }} aria-hidden />
                      {r.language.name}
                    </span>
                  ) : null}
                </span>
                <span className="hidden h-1 rounded-full bg-surface sm:block" aria-hidden>
                  <span className="block h-1 rounded-full bg-accent" style={{ width: `${(r.commits / max) * 100}%` }} />
                </span>
                <span className="text-right font-mono text-sm tabular-nums">
                  {fmt(r.commits, locale)} <span className="text-xs text-muted">{t.commits(r.commits)}</span>
                </span>
              </a>
            </li>
          ))
        : Array.from({ length: 3 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 py-[1.1rem]">
              <span className="skeleton h-3 w-5" />
              <span className="skeleton h-3 w-48" />
              <span className="skeleton ml-auto h-3 w-16" />
            </li>
          ))}
    </ol>
  );
}

export function FooterUpdated({ locale }: { locale: Locale }) {
  const t = dict[locale].footer;
  const { data } = useStats();
  if (!data) return null;
  const when = new Date(data.updatedAt).toLocaleString(LOCALES[locale].intl, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return (
    <span>
      {t.fetched(when)}
      {data.stale ? t.cachedCopy : ""}.
    </span>
  );
}
