import { describe, expect, it } from "vitest";
import { STREAK_TIME_ZONE, dayNumber, localDate } from "@/lib/github/dates";

describe("localDate", () => {
  it("stays on the previous day in São Paulo after 21:00 local time", () => {
    expect(localDate(new Date("2026-12-07T01:12:00Z"), STREAK_TIME_ZONE)).toBe("2026-12-06");
    expect(localDate(new Date("2026-12-07T01:12:00Z"), "UTC")).toBe("2026-12-07");
  });

  it("turns the day at local midnight", () => {
    expect(localDate(new Date("2026-12-07T02:59:59Z"), STREAK_TIME_ZONE)).toBe("2026-12-06");
    expect(localDate(new Date("2026-12-07T03:00:00Z"), STREAK_TIME_ZONE)).toBe("2026-12-07");
  });

  it("pads month and day", () => {
    expect(localDate(new Date("2026-01-05T12:00:00Z"), STREAK_TIME_ZONE)).toBe("2026-01-05");
  });
});

describe("dayNumber", () => {
  it("counts consecutive dates one apart, across month and year ends", () => {
    expect(dayNumber("2026-12-01") - dayNumber("2026-11-30")).toBe(1);
    expect(dayNumber("2026-01-01") - dayNumber("2025-12-31")).toBe(1);
  });
});
