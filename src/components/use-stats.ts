"use client";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import type { Stats } from "@/lib/github/types";

async function fetcher(url: string): Promise<Stats> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`status ${res.status}`);
  return res.json();
}

/** Shared by every live section; SWR dedupes them into one request per poll. */
export function useStats() {
  return useSWR<Stats>("/api/github-stats", fetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
    dedupingInterval: 30_000,
    keepPreviousData: true,
    errorRetryCount: 3,
  });
}

export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}

export function timeAgo(iso: string, now: number, locale: Locale) {
  const t = dict[locale].time;
  if (!now) return t.justNow;
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return t.justNow;
  if (mins < 60) return t.min(mins);
  const h = Math.round(mins / 60);
  if (h < 48) return t.hours(h);
  return t.days(Math.round(h / 24));
}

export const fmt = (n: number, locale: Locale) => n.toLocaleString(LOCALES[locale].intl);
