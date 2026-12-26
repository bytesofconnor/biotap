import { describe, expect, it } from "vitest";
import {
  computeModePercentile,
  formatModePercentileCopy,
  recordModeScore,
  validateModeRun,
} from "./modeRuns";

describe("multi-mode daily percentile math", () => {
  it("publishes You-beat percentiles only after eight finishers", () => {
    let buckets: number[] = [];
    for (const score of [1, 2, 2, 3, 3, 4, 5]) {
      buckets = recordModeScore(buckets, score, 5);
    }
    expect(computeModePercentile(4, buckets)).toBeNull();
    buckets = recordModeScore(buckets, 0, 5);
    expect(computeModePercentile(4, buckets)).toBe(75);
    expect(formatModePercentileCopy(75)).toBe("You beat 75% of players today");
    expect(formatModePercentileCopy(null)).toBeNull();
  });

  it("rejects unbounded or incomplete mode runs", () => {
    expect(
      validateModeRun({
        mode: "cousins",
        playerKey: "local-1",
        dateKey: "2026-12-26",
        score: 4,
        maxScore: 5,
        perfectCount: 0,
        mistakes: 1,
        completedAt: "2026-12-26T12:00:00.000Z",
      }).ok,
    ).toBe(true);
    expect(
      validateModeRun({
        mode: "cousins",
        playerKey: "",
        dateKey: "2026-12-26",
        score: 4,
        maxScore: 5,
        perfectCount: 0,
        mistakes: 1,
        completedAt: "2026-12-26T12:00:00.000Z",
      }).ok,
    ).toBe(false);
  });
});
