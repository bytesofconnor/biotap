import { beforeEach, describe, expect, it } from "vitest";
import type { RunResult } from "@/domain/types";
import { buildPersonalPeriodRecord, buildPersonalTrend } from "./rankingsClient";

function run(date: string, score: number, mode: RunResult["mode"] = "daily"): RunResult {
  return {
    id: `${date}-${mode}`,
    date,
    mode,
    puzzleNumber: 1,
    guesses: Array.from({ length: 5 }, (_, index) => ({
      speciesId: `sp-${index}`,
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 10,
      insideRange: index === 0,
      tappedRealm: null,
      baseScore: 80,
      multiplier: 1,
      points: Math.round(score / 5),
      percent: index === 0 ? 100 : 70,
    })),
    totalScore: score,
    maxScore: 1000,
    perfects: 1,
    completedAt: `${date}T12:00:00.000Z`,
  };
}

describe("rankings client personal notebook", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("builds day, month, and all-time records from local runs only", () => {
    const runs = [run("2026-12-22", 700), run("2026-12-23", 800), run("2026-12-24", 900), run("2026-11-30", 500)];
    const day = buildPersonalPeriodRecord(runs, "daily", "day", "2026-12-24");
    expect(day.primaryScore).toBe(900);
    expect(day.scoreTier).toBe("Field Naturalist");
    const month = buildPersonalPeriodRecord(runs, "daily", "month", "2026-12");
    expect(month.daysPlayed).toBe(3);
    expect(month.totalPoints).toBe(2400);
    expect(month.eligibleAvg).toBe(true);
    const all = buildPersonalPeriodRecord(runs, "daily", "all", "all");
    expect(all.daysPlayed).toBe(4);
    expect(all.bestStreak).toBe(3);
  });

  it("builds a personal trend without inventing rival scores", () => {
    const trend = buildPersonalTrend([run("2026-12-23", 640), run("2026-12-24", 710)], "daily", "day", "2026-12-24");
    expect(trend.map((point) => point.score)).toEqual([640, 710]);
  });
});
