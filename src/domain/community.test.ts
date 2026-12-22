import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { communityRoundAverages, impliedCommunityTotal } from "./community";
import { buildDailyPuzzle, globalAverageForDate } from "./daily";

describe("community baselines", () => {
  it("descends from tier 1 to tier 5 and stays deterministic", () => {
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, "2026-12-22", "daily");
    const first = communityRoundAverages("2026-12-22", puzzle.rounds, "daily");
    const second = communityRoundAverages("2026-12-22", puzzle.rounds, "daily");
    expect(first).toEqual(second);
    expect(first).toHaveLength(5);
    for (let i = 1; i < first.length; i++) {
      expect(first[i]!).toBeLessThan(first[i - 1]!);
    }
  });

  it("stays in the same neighborhood as the daily global average", () => {
    const date = "2026-12-22";
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
    const averages = communityRoundAverages(date, puzzle.rounds, "daily");
    const implied = impliedCommunityTotal(averages);
    const globalAvg = globalAverageForDate(date, "daily");
    expect(Math.abs(implied - globalAvg)).toBeLessThan(120);
  });
});
