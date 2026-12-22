import { describe, expect, it } from "vitest";
import { archiveDays } from "../archive";
import type { RunResult } from "../types";

function run(date: string, score: number, guesses = 5): RunResult {
  return {
    id: date,
    date,
    mode: "daily",
    puzzleNumber: 1,
    guesses: Array.from({ length: guesses }, () => ({
      speciesId: "polar-bear",
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 0,
      insideRange: true,
      tappedRealm: "Nearctic",
      baseScore: 100,
      multiplier: 1,
      points: 100,
      percent: 100,
    })),
    totalScore: score,
    maxScore: 1000,
    perfects: 0,
    completedAt: `${date}T00:00:00.000Z`,
  };
}

describe("prior day archive", () => {
  it("lists the last 7 days with completion and saved scores", () => {
    const days = archiveDays("2026-12-22", [run("2026-12-21", 640), run("2026-12-19", 120, 2)]);
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ date: "2026-12-21", completed: true, score: 640 });
    expect(days[2]).toMatchObject({ date: "2026-12-19", completed: false, score: null });
    expect(days[6]?.date).toBe("2026-12-15");
  });
});
