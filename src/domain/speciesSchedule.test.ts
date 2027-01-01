import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { addDays, selectDailySpecies } from "./daily";
import { connectionsPuzzleForDate, speciesIdsForPuzzle } from "./connections";
import { buildCousinsDaily } from "./cousinsOrTwins";
import { selectDailyFieldStories } from "./stories";
import { dailyTransectHasSpread, getTransectSpecies, selectDailyTransect } from "./transect";
import {
  LIVE_SCHEDULE_START,
  noRepeatWindowDays,
  resetSpeciesScheduleCache,
} from "./speciesSchedule";
import { publishedDailyIds } from "./publishedSchedule";
import type { Species } from "./types";

function minGap(datesToIds: Array<{ date: string; ids: string[] }>): number {
  const last = new Map<string, string>();
  let min = 999;
  for (const row of datesToIds) {
    for (const id of row.ids) {
      const previous = last.get(id);
      if (previous) min = Math.min(min, Math.round((Date.parse(row.date) - Date.parse(previous)) / 86_400_000));
      last.set(id, row.date);
    }
  }
  return min;
}

describe("2027 species schedule", () => {
  it("sizes no-repeat windows from each eligible pool and keeps the 30-day owner floor", () => {
    expect(noRepeatWindowDays(150, 5)).toBe(30);
    expect(noRepeatWindowDays(347, 5)).toBe(69);
    expect(noRepeatWindowDays(750, 5)).toBe(150);
    expect(noRepeatWindowDays(25, 5)).toBe(5);
    expect(noRepeatWindowDays(31, 5)).toBe(6);
  });

  it("keeps published days frozen through 2027-01-01", () => {
    expect(selectDailySpecies(SPECIES_CATALOG, "2027-01-01", "daily").map((species) => species.id)).toEqual(
      publishedDailyIds("2027-01-01"),
    );
    expect(selectDailySpecies(SPECIES_CATALOG, "2026-12-31", "birds").map((species) => species.id)).toEqual([
      "northern-cardinal",
      "atlantic-puffin",
      "hoatzin",
      "oilbird",
      "resplendent-quetzal",
    ]);
  });

  it("is deterministic for live 2027 dates", () => {
    resetSpeciesScheduleCache();
    const first = selectDailySpecies(SPECIES_CATALOG, "2027-06-15", "daily").map((species) => species.id);
    resetSpeciesScheduleCache();
    const second = selectDailySpecies(SPECIES_CATALOG, "2027-06-15", "daily").map((species) => species.id);
    expect(second).toEqual(first);
  }, 20000);

  it("does not rewrite frozen days when the catalog grows", () => {
    const grown: Species[] = [
      ...SPECIES_CATALOG,
      {
        ...SPECIES_CATALOG[0]!,
        id: "test-new-species",
        commonName: "Test New Species",
      },
    ];
    expect(selectDailySpecies(grown, "2027-01-01", "daily").map((species) => species.id)).toEqual(
      selectDailySpecies(SPECIES_CATALOG, "2027-01-01", "daily").map((species) => species.id),
    );
  });

  it("keeps live Daily 5, Birds, Stories, and Transect inside their no-repeat windows", () => {
    const dailyRows = [];
    const birdRows = [];
    const storyRows = [];
    const transectRows = [];
    let date = LIVE_SCHEDULE_START;
    for (let i = 0; i < 90; i += 1) {
      const daily = selectDailySpecies(SPECIES_CATALOG, date, "daily");
      const birds = selectDailySpecies(SPECIES_CATALOG, date, "birds");
      const stories = selectDailyFieldStories(SPECIES_CATALOG, date);
      const transect = selectDailyTransect(date);
      expect(new Set(daily.map((species) => species.realm)).size, date).toBeGreaterThanOrEqual(3);
      expect(daily.some((species) => stories.some((story) => story.id === species.id)), date).toBe(false);
      expect(dailyTransectHasSpread(transect.rounds.map((round) => getTransectSpecies(round.speciesId))), date).toBe(true);
      dailyRows.push({ date, ids: daily.map((species) => species.id) });
      birdRows.push({ date, ids: birds.map((species) => species.id) });
      storyRows.push({ date, ids: stories.map((species) => species.id) });
      transectRows.push({ date, ids: transect.rounds.map((round) => round.speciesId) });
      date = addDays(date, 1);
    }
    expect(minGap(dailyRows)).toBeGreaterThanOrEqual(noRepeatWindowDays(SPECIES_CATALOG.length, 5));
    expect(minGap(storyRows)).toBeGreaterThanOrEqual(noRepeatWindowDays(SPECIES_CATALOG.length, 5));
    expect(minGap(birdRows)).toBeGreaterThanOrEqual(15);
    expect(minGap(transectRows)).toBeGreaterThanOrEqual(4);
  });

  it("keeps Relatives pairs free of same-day species collisions", () => {
    let date = LIVE_SCHEDULE_START;
    for (let i = 0; i < 30; i += 1) {
      const pairs = buildCousinsDaily(date);
      const ids = pairs.flatMap((pair) => [pair.leftId, pair.rightId]);
      expect(new Set(ids).size, date).toBe(ids.length);
      expect(connectionsPuzzleForDate(date).id).toBeTruthy();
      expect(speciesIdsForPuzzle(connectionsPuzzleForDate(date))).toHaveLength(9);
      date = addDays(date, 1);
    }
  });
});
