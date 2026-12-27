import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID, SPECIES_CATALOG } from "@/data";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { ARCHIVE_START_DATE } from "../archive";
import { addDays, buildDailyPuzzle } from "../daily";
import { DAILY_PINS, pinnedDailyDates, pinnedDailySpeciesIds } from "../dailyPins";

describe("pinned Daily 5 history", () => {
  it("covers every archive day through the checked-in horizon", () => {
    expect(DAILY_PINS.start).toBe(ARCHIVE_START_DATE);
    expect(DAILY_PINS.through).toBe("2026-12-26");
    let date = ARCHIVE_START_DATE;
    const missing: string[] = [];
    while (date <= DAILY_PINS.through) {
      if (!pinnedDailySpeciesIds(date)) missing.push(date);
      date = addDays(date, 1);
    }
    expect(missing).toEqual([]);
    expect(pinnedDailyDates()[0]).toBe(ARCHIVE_START_DATE);
    expect(pinnedDailyDates().at(-1)).toBe(DAILY_PINS.through);
  });

  it("keeps every pinned day's five species stable, catalogued, and modeled", () => {
    for (const date of pinnedDailyDates()) {
      const pinned = pinnedDailySpeciesIds(date);
      expect(pinned, date).toHaveLength(5);
      expect(new Set(pinned).size, `${date} unique`).toBe(5);
      for (const id of pinned ?? []) {
        expect(SPECIES_BY_ID[id], `${date} missing species ${id}`).toBeTruthy();
        expect(SPECIMEN_MODELS[id], `${date} missing model ${id}`).toBeTruthy();
      }
      const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
      expect(puzzle.rounds.map((round) => round.speciesId), date).toEqual(pinned);
    }
  });
});
