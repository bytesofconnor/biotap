import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import {
  applyStreak,
  buildDailyPuzzle,
  daily3dSpeciesPool,
  dailyIllustratedSpeciesPool,
  formatShareCard,
  priorDates,
  puzzleNumberForDate,
  selectDailySpecies,
  visibleStreak,
} from "./daily";
import type { RunResult } from "./types";

describe("daily selection", () => {
  it("is deterministic for a given date", () => {
    const a = selectDailySpecies(SPECIES_CATALOG, "2026-12-22", "daily").map((s) => s.id);
    const b = selectDailySpecies(SPECIES_CATALOG, "2026-12-22", "daily").map((s) => s.id);
    expect(a).toEqual(b);
  });

  it("escalates difficulty from tier 1 to 5", () => {
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, "2026-12-22", "daily");
    expect(puzzle.rounds.map((round) => round.difficulty)).toEqual([1, 2, 3, 4, 5]);
    expect(puzzle.rounds.map((round) => round.multiplier)).toEqual([1, 1, 2, 3, 3]);
  });

  it("keeps illustrated Daily 5 rounds sorted by difficulty", () => {
    const puzzle = buildDailyPuzzle(SPECIES_CATALOG, "2026-12-27", "daily");
    const difficulties = puzzle.rounds.map((round) => round.difficulty);
    expect(difficulties.every((tier, index) => index === 0 || tier >= difficulties[index - 1]!)).toBe(true);
    expect(puzzle.rounds.map((round) => round.multiplier)).toEqual([1, 1, 2, 3, 3]);
  });

  it("builds a birds puzzle from bird species only", () => {
    const birds = selectDailySpecies(SPECIES_CATALOG, "2026-12-22", "birds");
    expect(birds).toHaveLength(5);
    expect(birds.every((species) => species.taxon === "Birds")).toBe(true);
    expect(birds.every((species) => species.id !== "california-condor" && species.id !== "stellers-sea-eagle")).toBe(true);
  });

  it("changes with the date seed", () => {
    const a = selectDailySpecies(SPECIES_CATALOG, "2026-12-28", "daily").map((s) => s.id);
    const b = selectDailySpecies(SPECIES_CATALOG, "2026-12-27", "daily").map((s) => s.id);
    expect(a).not.toEqual(b);
  });

  it("draws live Daily 5 from the full illustrated catalog", () => {
    const models = daily3dSpeciesPool(SPECIES_CATALOG);
    const pool = dailyIllustratedSpeciesPool(SPECIES_CATALOG);
    expect(models.length).toBe(Object.keys(SPECIMEN_MODELS).length);
    expect(models).toHaveLength(80);
    expect(pool.length).toBeGreaterThanOrEqual(150);
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(pool.some((species) => species.id === "andean-condor")).toBe(true);
    expect(pool.some((species) => species.id === "california-condor")).toBe(true);
    expect(pool.some((species) => species.id === "european-bison")).toBe(true);
    expect(models.some((species) => species.id === "california-condor")).toBe(false);

    for (const date of ["2026-12-27", "2026-12-28", "2026-12-29"]) {
      const daily = selectDailySpecies(SPECIES_CATALOG, date, "daily");
      expect(daily).toHaveLength(5);
      expect(new Set(daily.map((species) => species.id)).size).toBe(5);
      expect(daily.every((species) => Boolean(species.media.model3dUrl || species.media.cutoutUrl))).toBe(true);
    }
  });

  it("keeps Birds Mode on recorded birds even when they lack a 3D model", () => {
    const birds = selectDailySpecies(SPECIES_CATALOG, "2026-12-22", "birds");
    expect(birds.some((species) => !SPECIMEN_MODELS[species.id])).toBe(true);
  });

  it("keeps published Birds Mode days on the prior recorded-bird pool", () => {
    expect(selectDailySpecies(SPECIES_CATALOG, "2026-12-24", "birds").map((species) => species.id)).toEqual([
      "keel-billed-toucan",
      "atlantic-puffin",
      "himalayan-monal",
      "kagu",
      "new-caledonian-crow",
    ]);
    expect(
      selectDailySpecies(SPECIES_CATALOG, "2026-12-31", "birds").some((species) =>
        ["common-loon", "eurasian-hoopoe", "great-horned-owl", "laughing-kookaburra", "sandhill-crane"].includes(
          species.id,
        ),
      ),
    ).toBe(false);
  });

  it("still builds a Daily 5 when the illustrated pool is only five species", () => {
    const tiny = dailyIllustratedSpeciesPool(SPECIES_CATALOG).slice(0, 5);
    expect(() => selectDailySpecies(tiny, "2026-12-23", "daily")).not.toThrow();
    const chosen = selectDailySpecies(tiny, "2026-12-23", "daily");
    expect(chosen).toHaveLength(5);
    expect(new Set(chosen.map((species) => species.id)).size).toBe(5);
  });
});

describe("streaks and archive", () => {
  it("starts and continues a streak", () => {
    const first = applyStreak({ current: 0, best: 0, lastCompletedDate: null }, "2026-12-21");
    expect(first.current).toBe(1);
    const second = applyStreak(first, "2026-12-22");
    expect(second.current).toBe(2);
    expect(second.best).toBe(2);
  });

  it("resets after a missed day and hides a stale streak", () => {
    const stale = applyStreak({ current: 4, best: 4, lastCompletedDate: "2026-12-18" }, "2026-12-22");
    expect(stale.current).toBe(1);
    expect(visibleStreak({ current: 4, best: 4, lastCompletedDate: "2026-12-18" }, "2026-12-22")).toBe(0);
  });

  it("lists prior archive dates", () => {
    expect(priorDates("2026-12-22", 3)).toEqual(["2026-12-21", "2026-12-20", "2026-12-19"]);
    expect(puzzleNumberForDate("2026-01-01")).toBe(1);
  });
});

describe("share card", () => {
  it("formats an emoji grid and score", () => {
    const result: RunResult = {
      id: "x",
      date: "2026-12-22",
      mode: "daily",
      puzzleNumber: 356,
      guesses: [
        {
          speciesId: "a",
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 0,
          insideRange: true,
          tappedRealm: "Palearctic",
          baseScore: 100,
          multiplier: 1,
          points: 100,
          percent: 100,
        },
        {
          speciesId: "b",
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 400,
          insideRange: false,
          tappedRealm: "Palearctic",
          baseScore: 72,
          multiplier: 1,
          points: 72,
          percent: 72,
        },
        {
          speciesId: "c",
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 900,
          insideRange: false,
          tappedRealm: null,
          baseScore: 40,
          multiplier: 2,
          points: 80,
          percent: 40,
        },
        {
          speciesId: "d",
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 2000,
          insideRange: false,
          tappedRealm: null,
          baseScore: 10,
          multiplier: 3,
          points: 30,
          percent: 10,
        },
        {
          speciesId: "e",
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 0,
          insideRange: true,
          tappedRealm: "Oceanic",
          baseScore: 100,
          multiplier: 3,
          points: 300,
          percent: 100,
        },
      ],
      totalScore: 582,
      maxScore: 1000,
      perfects: 2,
      completedAt: "2026-12-22T00:00:00.000Z",
    };
    const card = formatShareCard(result, { streak: 2, origin: "https://biotap-zeta.vercel.app" });
    expect(card.grid).toBe("🟩🟨🟧⬛🟩");
    expect(card.text).toBe(
      [
        "WALLACEA · DAILY #356",
        "582 / 1,000",
        "🟢 0.0 km  🟡 400 km  🟠 900 km",
        "🟠 2,000 km  🟢 0.0 km",
        "Ridge Scout · 2-day streak",
        "Can you read the planet better?",
        "https://biotap-zeta.vercel.app/play/daily",
      ].join("\n"),
    );
  });
});
