import { describe, expect, it } from "vitest";
import { highlights } from "@/lib/github/aggregate";
import type { WindowSummary } from "@/lib/github/types";

const NOW = new Date("2026-11-30T12:00:00Z");

function win(days: [string, number][]): WindowSummary {
  return {
    from: "",
    to: "",
    totals: { commits: 0, pullRequests: 0, reviews: 0, issues: 0, restricted: 0, contributions: 0 },
    days: days.map(([date, count]) => ({ date, count, color: "", level: count ? "FIRST_QUARTILE" : "NONE" })),
    commitRepos: [],
    otherRepos: [],
  };
}

describe("highlights", () => {
  it("finds the longest streak, even across a year boundary", () => {
    const h = highlights(
      [
        win([["2025-12-29", 1], ["2025-12-30", 2], ["2025-12-31", 1]]),
        win([["2026-01-01", 5], ["2026-01-02", 0], ["2026-03-10", 1], ["2026-03-11", 1]]),
      ],
      NOW,
    );
    expect(h.longestStreak).toEqual({ days: 4, start: "2025-12-29", end: "2026-01-01" });
    expect(h.thisYear).toEqual({ year: 2026, contributions: 7 });
    expect(h.bestDay).toEqual({ date: "2026-01-01", count: 5 });
  });

  it("breaks a streak on a missing date, not only on a zero day", () => {
    const h = highlights([win([["2026-05-01", 1], ["2026-05-02", 1], ["2026-05-04", 1]])], NOW);
    expect(h.longestStreak).toEqual({ days: 2, start: "2026-05-01", end: "2026-05-02" });
  });

  it("keeps the earliest streak and day on ties", () => {
    const h = highlights([win([["2026-02-01", 3], ["2026-02-03", 3]])], NOW);
    expect(h.longestStreak).toEqual({ days: 1, start: "2026-02-01", end: "2026-02-01" });
    expect(h.bestDay).toEqual({ date: "2026-02-01", count: 3 });
  });

  it("handles an account with no contributions", () => {
    expect(highlights([win([["2026-01-01", 0]])], NOW)).toEqual({
      thisYear: { year: 2026, contributions: 0 },
      longestStreak: { days: 0, start: null, end: null },
      currentStreak: { days: 0, start: null, end: null },
      bestDay: { date: null, count: 0 },
    });
  });

  it("dedupes a date that appears in two windows", () => {
    const h = highlights([win([["2026-01-01", 2]]), win([["2026-01-01", 2]])], NOW);
    expect(h.thisYear.contributions).toBe(2);
  });
});

describe("current streak", () => {
  const days: [string, number][] = [
    ["2026-11-28", 3],
    ["2026-11-29", 0],
    ["2026-11-30", 2],
    ["2026-12-01", 1],
    ["2026-12-02", 4],
  ];
  const at = (iso: string, extra: [string, number][] = []) =>
    highlights([win([...days, ...extra])], new Date(iso)).currentStreak;

  it("counts the run that ends today", () => {
    expect(at("2026-12-02T15:00:00Z")).toEqual({ days: 3, start: "2026-11-30", end: "2026-12-02" });
  });

  it("keeps the streak alive while today has no contributions yet", () => {
    expect(at("2026-12-03T15:00:00Z", [["2026-12-03", 0]])).toEqual({ days: 3, start: "2026-11-30", end: "2026-12-02" });
  });

  it("uses São Paulo time, not UTC, to decide what today is", () => {
    // 01:00 UTC on Dec 4 is still 22:00 on Dec 3 in São Paulo, so Dec 2 is yesterday.
    expect(at("2026-12-04T01:00:00Z").days).toBe(3);
    expect(highlights([win(days)], new Date("2026-12-04T01:00:00Z"), "UTC").currentStreak.days).toBe(0);
  });

  it("counts an evening contribution GitHub files under the next UTC day", () => {
    expect(at("2026-12-03T01:30:00Z", [["2026-12-03", 2]])).toEqual({ days: 4, start: "2026-11-30", end: "2026-12-03" });
  });

  it("drops to zero once a whole local day passes with no contribution", () => {
    expect(at("2026-12-04T03:00:00Z")).toEqual({ days: 0, start: null, end: null });
  });

  it("bridges a year boundary", () => {
    const h = highlights([win([["2025-12-31", 1]]), win([["2026-01-01", 1]])], new Date("2026-01-01T12:00:00Z"));
    expect(h.currentStreak).toEqual({ days: 2, start: "2025-12-31", end: "2026-01-01" });
  });
});
