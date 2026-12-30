import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { addDays } from "./daily";
import { selectDailyFieldStories } from "./stories";
import {
  illustratedSpeciesPool,
  noRepeatWindowDays,
  selectIllustratedDailySpecies,
} from "./illustratedSchedule";

function idsForDaily(date: string): string[] {
  return selectIllustratedDailySpecies(SPECIES_CATALOG, date).map((species) => species.id);
}

function idsForStories(date: string): string[] {
  return selectDailyFieldStories(SPECIES_CATALOG, date).map((species) => species.id);
}

function collectWindow(start: string, days: number, pick: (date: string) => string[]): string[] {
  const ids: string[] = [];
  let date = start;
  for (let i = 0; i < days; i += 1) {
    ids.push(...pick(date));
    date = addDays(date, 1);
  }
  return ids;
}

function monthBounds(year: number, month: number): { start: string; end: string; days: number } {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
  return { start, end, days: last };
}

describe("illustrated Daily 5 and Field Stories schedule", () => {
  const pool = illustratedSpeciesPool(SPECIES_CATALOG);

  it("covers every catalog species with a 3D model or cutout plate", () => {
    expect(SPECIES_CATALOG).toHaveLength(150);
    expect(pool).toHaveLength(150);
    expect(noRepeatWindowDays(pool.length)).toBe(30);
    expect(noRepeatWindowDays(350)).toBe(70);
    expect(noRepeatWindowDays(750)).toBe(150);
  });

  it("is deterministic for Daily 5 and Field Stories", () => {
    expect(idsForDaily("2026-12-27")).toEqual(idsForDaily("2026-12-27"));
    expect(idsForStories("2026-12-27")).toEqual(idsForStories("2026-12-27"));
    expect(idsForDaily("2026-12-27")).not.toEqual(idsForDaily("2026-12-28"));
    expect(idsForStories("2026-12-27")).not.toEqual(idsForStories("2026-12-28"));
  });

  it("never repeats a Daily 5 species inside any 30-day rolling window", () => {
    let start = "2026-12-27";
    for (let i = 0; i < 90; i += 1) {
      const ids = collectWindow(start, 30, idsForDaily);
      expect(ids, start).toHaveLength(150);
      expect(new Set(ids).size, `${start} daily rolling`).toBe(150);
      start = addDays(start, 1);
    }
  });

  it("never repeats a Field Stories species inside any 30-day rolling window", () => {
    let start = "2026-12-27";
    for (let i = 0; i < 90; i += 1) {
      const ids = collectWindow(start, 30, idsForStories);
      expect(ids, start).toHaveLength(150);
      expect(new Set(ids).size, `${start} stories rolling`).toBe(150);
      start = addDays(start, 1);
    }
  });

  it("keeps every calendar month free of Daily 5 and Field Stories repeats across each 30-day slice", () => {
    for (const year of [2027, 2028]) {
      for (let month = 1; month <= 12; month += 1) {
        const { start, days } = monthBounds(year, month);
        const dailyIds = collectWindow(start, days, idsForDaily);
        const storyIds = collectWindow(start, days, idsForStories);
        if (days <= 30) {
          expect(new Set(dailyIds).size, `${start} daily month`).toBe(dailyIds.length);
          expect(new Set(storyIds).size, `${start} stories month`).toBe(storyIds.length);
        } else {
          // 31 days × 5 picks = 155 draws from a 150-species pool, so a full
          // 31-day month cannot be unique. Each 30-day slice still is.
          expect(new Set(collectWindow(start, 30, idsForDaily)).size, `${start} daily first 30`).toBe(150);
          expect(new Set(collectWindow(addDays(start, 1), 30, idsForDaily)).size, `${start} daily last 30`).toBe(150);
          expect(new Set(collectWindow(start, 30, idsForStories)).size, `${start} stories first 30`).toBe(150);
          expect(new Set(collectWindow(addDays(start, 1), 30, idsForStories)).size, `${start} stories last 30`).toBe(150);
          expect(new Set(dailyIds).size, `${start} daily 31-day month`).toBe(150);
          expect(new Set(storyIds).size, `${start} stories 31-day month`).toBe(150);
          expect(idsForDaily(addDays(start, 30)), `${start} daily day 31`).toEqual(idsForDaily(start));
          expect(idsForStories(addDays(start, 30)), `${start} stories day 31`).toEqual(idsForStories(start));
        }
      }
    }
  });

  it("keeps biome, realm, and taxonomic variety inside each illustrated day", () => {
    let date = "2026-12-27";
    for (let i = 0; i < 30; i += 1) {
      for (const [label, species] of [
        ["daily", selectIllustratedDailySpecies(SPECIES_CATALOG, date)],
        ["stories", selectDailyFieldStories(SPECIES_CATALOG, date)],
      ] as const) {
        expect(species, `${label} ${date}`).toHaveLength(5);
        expect(new Set(species.map((entry) => entry.realm)).size, `${label} ${date} realms`).toBeGreaterThanOrEqual(3);
        expect(new Set(species.map((entry) => entry.taxon)).size, `${label} ${date} taxons`).toBeGreaterThanOrEqual(2);
        expect(new Set(species.map((entry) => entry.biomeCue)).size, `${label} ${date} biomes`).toBeGreaterThanOrEqual(3);
      }
      date = addDays(date, 1);
    }
  });
});
