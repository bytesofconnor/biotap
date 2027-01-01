import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { buildDailyPuzzle } from "@/domain/daily";
import {
  SEED_ARCHIVE_DAYS,
  SEED_FUTURE_DAYS,
  buildConvexSeedPlan,
  parseConvexSeedArgs,
  seedDateWindow,
  shouldKeepPublishedPuzzle,
  summarizeSeedPlan,
} from "./convexSeed";

describe("convex seed builder", () => {
  const today = "2026-12-24";

  it("covers the archive window, today, and the next 30 days for both modes", () => {
    const dates = seedDateWindow(today);
    expect(dates).toHaveLength(SEED_ARCHIVE_DAYS + 1 + SEED_FUTURE_DAYS);
    expect(dates[0]).toBe("2026-12-10");
    expect(dates.at(-1)).toBe("2027-01-23");
    expect(dates).toContain(today);
  });

  it("builds deterministic species and puzzle rows from the shipped catalog", () => {
    const plan = buildConvexSeedPlan(today, SPECIES_CATALOG);
    expect(plan.species).toHaveLength(SPECIES_CATALOG.length);
    expect(plan.species[0]).toMatchObject({
      speciesId: SPECIES_CATALOG[0]?.id,
      commonName: SPECIES_CATALOG[0]?.commonName,
    });
    expect(plan.dailyPuzzles).toHaveLength(plan.dates.length * 2);

    for (const row of plan.dailyPuzzles) {
      const puzzle = buildDailyPuzzle(SPECIES_CATALOG, row.date, row.mode);
      expect(row.speciesIds).toEqual(puzzle.rounds.map((round) => round.speciesId));
      expect(row.puzzleNumber).toBe(puzzle.puzzleNumber);
      expect(row.speciesIds).toHaveLength(5);
    }

    const again = buildConvexSeedPlan(today, SPECIES_CATALOG);
    expect(again).toEqual(plan);
    expect(summarizeSeedPlan(plan)).toContain(`species=${SPECIES_CATALOG.length}`);
  });

  it("keeps already published puzzle rows from before the expanded schedule", () => {
    expect(shouldKeepPublishedPuzzle("2026-12-31", true)).toBe(true);
    expect(shouldKeepPublishedPuzzle("2026-12-31", false)).toBe(false);
    expect(shouldKeepPublishedPuzzle("2027-01-01", true)).toBe(true);
    expect(shouldKeepPublishedPuzzle("2027-01-02", true)).toBe(false);
  });

  it("parses dry-run CLI flags without requiring a Convex URL", () => {
    expect(parseConvexSeedArgs(["--dry-run", "--today", today], {})).toEqual({
      dryRun: true,
      url: null,
      today,
    });
    expect(
      parseConvexSeedArgs(["--url", "https://example.convex.cloud"], {
        NEXT_PUBLIC_CONVEX_URL: "https://ignored.convex.cloud",
      }),
    ).toMatchObject({
      dryRun: false,
      url: "https://example.convex.cloud",
    });
  });
});
