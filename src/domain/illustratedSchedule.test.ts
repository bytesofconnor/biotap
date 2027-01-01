import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { WAVE350_SPECIES_IDS } from "@/data/species-wave350";
import { WAVE750_SPECIES_IDS } from "@/data/species-wave750";
import { addDays } from "./daily";
import { selectDailyFieldStories } from "./stories";
import {
  EXPANDED_SCHEDULE_START,
  illustratedSpeciesPool,
  illustratedSpeciesPoolForDate,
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

describe("illustrated Daily 5 and Field Stories schedule", () => {
  const pool = illustratedSpeciesPool(SPECIES_CATALOG);
  const publishedPool = illustratedSpeciesPoolForDate(SPECIES_CATALOG, "2026-12-27");
  const expandedPool = illustratedSpeciesPoolForDate(SPECIES_CATALOG, EXPANDED_SCHEDULE_START);

  it("covers every catalog species with a 3D model or cutout plate", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(pool).toHaveLength(SPECIES_CATALOG.length);
    expect(publishedPool).toHaveLength(150);
    expect(expandedPool.length).toBe(347);
    expect(illustratedSpeciesPoolForDate(SPECIES_CATALOG, "2027-01-02")).toHaveLength(SPECIES_CATALOG.length);
    expect(noRepeatWindowDays(150)).toBe(30);
    expect(noRepeatWindowDays(expandedPool.length)).toBe(Math.floor(expandedPool.length / 5));
    expect(noRepeatWindowDays(350)).toBe(70);
    expect(noRepeatWindowDays(750)).toBe(150);
  });

  it("keeps already published illustrated days on the prior pool", () => {
    for (const date of ["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"]) {
      expect(idsForDaily(date).some((id) => WAVE350_SPECIES_IDS.has(id)), date).toBe(false);
      expect(idsForStories(date).some((id) => WAVE350_SPECIES_IDS.has(id)), date).toBe(false);
    }
  });

  it("keeps published days through 2027-01-01 free of Wave 750 species", () => {
    for (const date of ["2026-12-31", "2027-01-01"]) {
      expect(idsForDaily(date).some((id) => WAVE750_SPECIES_IDS.has(id)), date).toBe(false);
      expect(idsForStories(date).some((id) => WAVE750_SPECIES_IDS.has(id)), date).toBe(false);
    }
  });

  it("is deterministic for Daily 5 and Field Stories", () => {
    expect(idsForDaily("2026-12-27")).toEqual(idsForDaily("2026-12-27"));
    expect(idsForStories("2026-12-27")).toEqual(idsForStories("2026-12-27"));
    expect(idsForDaily("2027-01-01")).toEqual(idsForDaily("2027-01-01"));
    expect(idsForStories("2027-01-01")).toEqual(idsForStories("2027-01-01"));
    expect(idsForDaily("2027-01-01")).not.toEqual(idsForDaily("2027-01-02"));
    expect(idsForStories("2027-01-01")).not.toEqual(idsForStories("2027-01-02"));
  });

  it("never repeats a Daily 5 species inside the published 30-day window", () => {
    const ids = collectWindow("2026-12-27", 5, idsForDaily);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("never repeats a species inside the expanded no-repeat window", () => {
    const livePool = illustratedSpeciesPoolForDate(SPECIES_CATALOG, "2027-01-02");
    const windowDays = noRepeatWindowDays(livePool.length);
    expect(windowDays).toBe(150);
    const spanDays = windowDays + 11 * 7;
    const dailyByDay: string[][] = [];
    const storiesByDay: string[][] = [];
    let date = "2027-01-02";
    for (let i = 0; i < spanDays; i += 1) {
      dailyByDay.push(idsForDaily(date));
      storiesByDay.push(idsForStories(date));
      date = addDays(date, 1);
    }
    for (let i = 0; i < 12; i += 1) {
      const start = addDays("2027-01-02", i * 7);
      const dailyIds = dailyByDay.slice(i * 7, i * 7 + windowDays).flat();
      const storyIds = storiesByDay.slice(i * 7, i * 7 + windowDays).flat();
      expect(dailyIds, start).toHaveLength(windowDays * 5);
      expect(new Set(dailyIds).size, `${start} daily rolling`).toBe(dailyIds.length);
      expect(new Set(storyIds).size, `${start} stories rolling`).toBe(storyIds.length);
    }
  }, 30000);

  it("keeps every live 2027 calendar month free of Daily 5 and Field Stories repeats", () => {
    const windowDays = noRepeatWindowDays(illustratedSpeciesPoolForDate(SPECIES_CATALOG, "2027-01-02").length);
    expect(windowDays).toBeGreaterThanOrEqual(30);
    for (const year of [2027, 2028]) {
      for (let month = 1; month <= 12; month += 1) {
        const start = year === 2027 && month === 1 ? "2027-01-02" : `${year}-${String(month).padStart(2, "0")}-01`;
        const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const dayCount = year === 2027 && month === 1 ? last - 1 : last;
        const dailyIds = collectWindow(start, dayCount, idsForDaily);
        const storyIds = collectWindow(start, dayCount, idsForStories);
        expect(new Set(dailyIds).size, `${start} daily month`).toBe(dailyIds.length);
        expect(new Set(storyIds).size, `${start} stories month`).toBe(storyIds.length);
      }
    }
  }, 30000);

  it("keeps biome, realm, and taxonomic variety inside each illustrated day", () => {
    let date = "2026-12-27";
    for (let i = 0; i < 12; i += 1) {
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
