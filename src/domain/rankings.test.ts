import { describe, expect, it } from "vitest";
import {
  compareAllTimeStandings,
  compareDayStandings,
  compareMonthStandings,
  continuousRankPercentile,
  dateKey,
  defaultPublicDisplayName,
  formatRankDelta,
  groupDayAggregate,
  groupPeriodAggregate,
  isFutureDateKey,
  isValidDateKey,
  monthKey,
  parseRankingsQuery,
  prevDateKey,
  prevMonthKey,
  sanitizePublicDisplayName,
  utcPlus14DateKey,
  validateOfficialRun,
} from "./rankings";

describe("UTC period keys", () => {
  it("formats UTC calendar days and months", () => {
    const now = new Date("2026-12-24T23:30:00.000Z");
    expect(dateKey(now)).toBe("2026-12-24");
    expect(monthKey(now)).toBe("2026-12");
    expect(monthKey("2026-12-24")).toBe("2026-12");
    expect(prevDateKey("2026-03-01")).toBe("2026-02-28");
    expect(prevMonthKey("2026-01")).toBe("2025-12");
  });

  it("rejects impossible calendar dates", () => {
    expect(isValidDateKey("2026-12-24")).toBe(true);
    expect(isValidDateKey("2026-02-29")).toBe(false);
    expect(isValidDateKey("2026-13-01")).toBe(false);
    expect(isValidDateKey("12-24-2026")).toBe(false);
  });

  it("allows dateKeys through the UTC+14 calendar day", () => {
    const now = new Date("2026-12-24T12:00:00.000Z");
    expect(utcPlus14DateKey(now)).toBe("2026-12-25");
    expect(isFutureDateKey("2026-12-25", now)).toBe(false);
    expect(isFutureDateKey("2026-12-26", now)).toBe(true);
  });
});

describe("continuous rank percentile", () => {
  it("publishes only after eight ranked finishers", () => {
    expect(continuousRankPercentile(1, 7)).toBeNull();
    expect(continuousRankPercentile(1, 8)).toBe(100);
    expect(continuousRankPercentile(8, 8)).toBe(0);
    expect(continuousRankPercentile(2, 8)).toBe(Math.round((6 / 7) * 100));
  });
});

describe("rank delta labels", () => {
  it("formats climb, drop, hold, and first appearance", () => {
    expect(formatRankDelta(3, 7).label).toBe("▲ 4");
    expect(formatRankDelta(9, 4).label).toBe("▼ 5");
    expect(formatRankDelta(2, 2).label).toBe("—");
    expect(formatRankDelta(1, null).label).toBe("NEW");
  });
});

describe("tie-breakers", () => {
  it("ranks daily finishes by score, exact finds, then earlier completion", () => {
    const rows = [
      { playerKey: "b", score: 800, exactCount: 2, completedAt: "2026-12-24T10:00:00.000Z" },
      { playerKey: "a", score: 800, exactCount: 3, completedAt: "2026-12-24T12:00:00.000Z" },
      { playerKey: "c", score: 800, exactCount: 3, completedAt: "2026-12-24T09:00:00.000Z" },
      { playerKey: "d", score: 910, exactCount: 1, completedAt: "2026-12-24T18:00:00.000Z" },
    ].sort(compareDayStandings);
    expect(rows.map((row) => row.playerKey)).toEqual(["d", "c", "a", "b"]);
  });

  it("ranks monthly boards by points, then avg/day, days, and exact finds", () => {
    const rows = [
      { playerKey: "a", totalPoints: 2400, avgPerDay: 800, daysPlayed: 3, exactCount: 4 },
      { playerKey: "b", totalPoints: 2400, avgPerDay: 800, daysPlayed: 3, exactCount: 6 },
      { playerKey: "c", totalPoints: 2500, avgPerDay: 625, daysPlayed: 4, exactCount: 2 },
    ].sort((left, right) => compareMonthStandings(left, right, "points"));
    expect(rows.map((row) => row.playerKey)).toEqual(["c", "b", "a"]);
  });

  it("ranks all-time boards by career avg when that sort is selected", () => {
    const rows = [
      { playerKey: "a", totalPoints: 9000, careerAvg: 750, daysPlayed: 12, bestScore: 940, bestStreak: 6 },
      { playerKey: "b", totalPoints: 4000, careerAvg: 800, daysPlayed: 5, bestScore: 880, bestStreak: 5 },
    ].sort((left, right) => compareAllTimeStandings(left, right, "avg"));
    expect(rows.map((row) => row.playerKey)).toEqual(["b", "a"]);
  });
});

describe("group eligibility", () => {
  it("requires two active members for the daily group ladder", () => {
    const solo = groupDayAggregate([{ playerKey: "a", score: 900 }], 1);
    expect(solo.eligible).toBe(false);
    expect(solo.activeAvg).toBe(900);
    const pair = groupDayAggregate(
      [
        { playerKey: "a", score: 900 },
        { playerKey: "b", score: 700 },
        { playerKey: "c", score: null },
      ],
      3,
    );
    expect(pair.eligible).toBe(true);
    expect(pair.activeCount).toBe(2);
    expect(pair.activeAvg).toBe(800);
    expect(pair.totalPoints).toBe(1600);
  });

  it("requires two active members and enough monthly or career runs", () => {
    expect(groupPeriodAggregate([800, 700], 2, "month").eligible).toBe(false);
    expect(groupPeriodAggregate([800, 700], 3, "month").eligible).toBe(true);
    expect(groupPeriodAggregate([800, 700], 4, "all").eligible).toBe(false);
    expect(groupPeriodAggregate([800, 700], 5, "all").meanAvg).toBe(750);
  });
});

describe("official run validation", () => {
  const valid = {
    dateKey: "2026-12-24",
    mode: "daily",
    totalScore: 100 + 80 + 160 + 210 + 180,
    roundScores: [100, 80, 160, 210, 180],
    roundGuesses: [
      { lng: 10, lat: 20, distanceKm: 0, percent: 100, insideRange: true, points: 100 },
      { lng: 11, lat: 21, distanceKm: 40, percent: 80, insideRange: false, points: 80 },
      { lng: 12, lat: 22, distanceKm: 80, percent: 80, insideRange: false, points: 160 },
      { lng: 13, lat: 23, distanceKm: 120, percent: 70, insideRange: false, points: 210 },
      { lng: 14, lat: 24, distanceKm: 200, percent: 60, insideRange: false, points: 180 },
    ],
    completedAt: "2026-12-24T15:00:00.000Z",
  };

  it("accepts a bounded five-round official finish", () => {
    const result = validateOfficialRun(valid, new Date("2026-12-24T16:00:00.000Z"));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.exactCount).toBe(1);
  });

  it("rejects sum mismatches, bad coordinates, and future dates", () => {
    expect(validateOfficialRun({ ...valid, totalScore: 12 }, new Date("2026-12-24T16:00:00.000Z")).ok).toBe(false);
    expect(
      validateOfficialRun(
        {
          ...valid,
          roundGuesses: valid.roundGuesses.map((guess, index) => (index === 0 ? { ...guess, lat: 120 } : guess)),
        },
        new Date("2026-12-24T16:00:00.000Z"),
      ).ok,
    ).toBe(false);
    expect(validateOfficialRun({ ...valid, dateKey: "2026-12-27" }, new Date("2026-12-24T16:00:00.000Z")).ok).toBe(
      false,
    );
  });
});

describe("public names and query parsing", () => {
  it("strips control characters and never publishes emails", () => {
    expect(sanitizePublicDisplayName("Ada\u0007 Lovelace", "local-1")).toBe("Ada Lovelace");
    expect(sanitizePublicDisplayName("birder@example.com", "local-1")).toBe(defaultPublicDisplayName("local-1"));
    expect(sanitizePublicDisplayName("   ", "local-1")).toMatch(/^Naturalist #[0-9A-F]{4}$/);
  });

  it("validates rankings query params strictly", () => {
    const ok = parseRankingsQuery(new URLSearchParams("scope=groups&period=month&mode=birds&sort=avg"), new Date("2026-12-24T00:00:00.000Z"));
    expect(ok.ok).toBe(false);
    const parsed = parseRankingsQuery(new URLSearchParams("period=month&mode=birds"), new Date("2026-12-24T00:00:00.000Z"));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.query.periodKey).toBe("2026-12");
      expect(parsed.query.sort).toBe("points");
    }
    expect(parseRankingsQuery(new URLSearchParams("limit=0")).ok).toBe(false);
    expect(parseRankingsQuery(new URLSearchParams("mode=endless")).ok).toBe(false);
    expect(parseRankingsQuery(new URLSearchParams("playerKey=bad key")).ok).toBe(false);
  });
});
