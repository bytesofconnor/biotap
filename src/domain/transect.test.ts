import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID } from "@/data";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import { addDays } from "./daily";
import {
  TRANSECT_DECAY_METERS,
  TRANSECT_MAX_METERS,
  TRANSECT_MIN_METERS,
  TRANSECT_ROUND_MAX,
  TRANSECT_RUN_MAX,
  TRANSECT_SPECIES,
  dailyTransectHasSpread,
  dailyTransectSpeciesPool,
  formatTransectDelta,
  formatTransectReadout,
  formatTransectShareText,
  getTransectSpecies,
  metersToUnit,
  scoreTransectGuess,
  selectDailyTransect,
  selectPracticeTransect,
  snapMetersForZone,
  transectHas3dModel,
  transectScoreTone,
  unitToMeters,
  VERTICAL_ZONES,
  zoneForMeters,
} from "./transect";

describe("transect dataset", () => {
  it("curates at least 30 catalog species with valid vertical bands", () => {
    expect(TRANSECT_SPECIES.length).toBeGreaterThanOrEqual(30);
    const ids = new Set<string>();
    for (const entry of TRANSECT_SPECIES) {
      expect(SPECIES_BY_ID[entry.speciesId], entry.speciesId).toBeTruthy();
      expect(ids.has(entry.speciesId), entry.speciesId).toBe(false);
      ids.add(entry.speciesId);
      expect(entry.minMeters).toBeLessThanOrEqual(entry.sweetSpotMeters);
      expect(entry.sweetSpotMeters).toBeLessThanOrEqual(entry.maxMeters);
      expect(entry.minMeters).toBeGreaterThanOrEqual(TRANSECT_MIN_METERS);
      expect(entry.maxMeters).toBeLessThanOrEqual(TRANSECT_MAX_METERS);
      expect(entry.habitatClue).not.toMatch(/\d/);
      expect(entry.whyHere.length).toBeGreaterThan(24);
      expect(SPECIES_BY_ID[entry.speciesId]?.fieldNote.elevation).toBe(entry.sourceNote);
    }
  });

  it("covers marine, lowland, and mountain life across the six zones", () => {
    const buckets = new Set(TRANSECT_SPECIES.map((entry) => entry.bucket));
    expect(buckets).toEqual(new Set(["marine", "lowland", "mountain"]));
    expect(zoneForMeters(-1200).name).toBe("Deep Ocean");
    expect(zoneForMeters(-40).name).toBe("Sunlit Sea & Reef");
    expect(zoneForMeters(0).name).toBe("Coast & Wetlands");
    expect(zoneForMeters(900).name).toBe("Forest & Savanna");
    expect(zoneForMeters(2400).name).toBe("Mountain Slopes");
    expect(zoneForMeters(4200).name).toBe("High Alpine Peaks");
  });
});

describe("daily transect selection", () => {
  it("is deterministic for a date and mixes marine, lowland, and mountain species", () => {
    const first = selectDailyTransect("2026-12-26");
    const second = selectDailyTransect("2026-12-26");
    expect(first).toEqual(second);
    expect(first.rounds).toHaveLength(5);
    expect(first.puzzleNumber).toBeGreaterThan(0);
    const buckets = first.rounds.map((round) => getTransectSpecies(round.speciesId).bucket);
    expect(buckets.filter((bucket) => bucket === "marine").length).toBeGreaterThanOrEqual(1);
    expect(buckets.filter((bucket) => bucket === "lowland").length).toBeGreaterThanOrEqual(1);
    expect(buckets.filter((bucket) => bucket === "mountain").length).toBeGreaterThanOrEqual(1);
    expect(new Set(first.rounds.map((round) => round.speciesId)).size).toBe(5);
  });

  it("changes with the date and keeps practice runs mixed", () => {
    const a = selectDailyTransect("2026-12-26").rounds.map((round) => round.speciesId).join(",");
    const b = selectDailyTransect("2026-12-27").rounds.map((round) => round.speciesId).join(",");
    expect(a).not.toBe(b);
    const practice = selectPracticeTransect("seed-a");
    expect(practice.mode).toBe("practice");
    expect(practice.rounds).toHaveLength(5);
    const buckets = new Set(practice.rounds.map((round) => getTransectSpecies(round.speciesId).bucket));
    expect(buckets.has("marine")).toBe(true);
    expect(buckets.has("lowland")).toBe(true);
    expect(buckets.has("mountain")).toBe(true);
  });

  it("limits Daily rounds to transect species with a shipped 3D model", () => {
    const pool = dailyTransectSpeciesPool();
    expect(pool.length).toBeGreaterThanOrEqual(24);
    expect(pool.every((entry) => transectHas3dModel(entry.speciesId))).toBe(true);
    expect(pool.every((entry) => Boolean(SPECIMEN_MODELS[entry.speciesId]))).toBe(true);
    expect(pool.some((entry) => entry.speciesId === "hawaiian-monk-seal")).toBe(false);
    expect(TRANSECT_SPECIES.some((entry) => entry.speciesId === "hawaiian-monk-seal")).toBe(true);
    expect(transectHas3dModel("beluga")).toBe(true);

    for (const bucket of ["marine", "lowland", "mountain"] as const) {
      expect(pool.filter((entry) => entry.bucket === bucket).length).toBeGreaterThanOrEqual(bucket === "lowland" ? 1 : 2);
    }

    for (const zone of VERTICAL_ZONES) {
      const inZone = pool.filter((entry) => zoneForMeters(entry.sweetSpotMeters).id === zone.id);
      expect(inZone.length, zone.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("builds 3D-only Daily puzzles with vertical spread across 60 consecutive dates", () => {
    let date = "2026-11-01";
    for (let i = 0; i < 60; i += 1) {
      const puzzle = selectDailyTransect(date);
      const entries = puzzle.rounds.map((round) => getTransectSpecies(round.speciesId));
      expect(puzzle.rounds).toHaveLength(5);
      expect(new Set(puzzle.rounds.map((round) => round.speciesId)).size).toBe(5);
      expect(entries.every((entry) => transectHas3dModel(entry.speciesId)), date).toBe(true);
      expect(dailyTransectHasSpread(entries), date).toBe(true);
      const buckets = entries.map((entry) => entry.bucket);
      expect(buckets.filter((bucket) => bucket === "marine")).toHaveLength(2);
      expect(buckets.filter((bucket) => bucket === "lowland")).toHaveLength(1);
      expect(buckets.filter((bucket) => bucket === "mountain")).toHaveLength(2);
      date = addDays(date, 1);
    }
  });

  it("keeps Practice on the full transect catalog, including species still waiting on a model", () => {
    const seen = new Set<string>();
    for (const seed of ["seed-a", "seed-b", "seed-c", "2026-12-27-practice", "monk-seal"]) {
      for (const round of selectPracticeTransect(seed).rounds) seen.add(round.speciesId);
    }
    expect([...seen].some((id) => !transectHas3dModel(id))).toBe(true);
  });

  it("pins a practice date whose rounds include a cutout-only species", () => {
    const puzzle = selectPracticeTransect("2026-12-27-practice");
    expect(puzzle.rounds[0]?.speciesId).toBe("hawaiian-monk-seal");
    expect(puzzle.rounds.some((round) => !transectHas3dModel(round.speciesId))).toBe(true);
    expect(transectHas3dModel("hawaiian-monk-seal")).toBe(false);
  });
});

describe("transect scoring", () => {
  it("awards 100 inside the real band and decays smoothly outside it", () => {
    const snow = getTransectSpecies("snow-leopard");
    expect(scoreTransectGuess(snow.sweetSpotMeters, snow)).toBe(TRANSECT_ROUND_MAX);
    expect(scoreTransectGuess(snow.minMeters, snow)).toBe(TRANSECT_ROUND_MAX);
    expect(scoreTransectGuess(snow.maxMeters, snow)).toBe(TRANSECT_ROUND_MAX);

    const near = scoreTransectGuess(snow.minMeters - 200, snow);
    const far = scoreTransectGuess(snow.minMeters - 1200, snow);
    expect(near).toBeLessThan(TRANSECT_ROUND_MAX);
    expect(far).toBeLessThan(near);
    expect(near).toBe(Math.round(TRANSECT_ROUND_MAX * Math.exp(-200 / TRANSECT_DECAY_METERS)));
    expect(scoreTransectGuess(-4000, snow)).toBeGreaterThanOrEqual(0);
  });

  it("caps a five-round run at 500", () => {
    const puzzle = selectDailyTransect("2026-01-12");
    const total = puzzle.rounds.reduce((sum, round) => {
      const entry = getTransectSpecies(round.speciesId);
      return sum + scoreTransectGuess(entry.sweetSpotMeters, entry);
    }, 0);
    expect(total).toBe(TRANSECT_RUN_MAX);
  });
});

describe("transect share text", () => {
  it("formats a spoiler-free daily share with a vertical accuracy row", () => {
    const text = formatTransectShareText(
      {
        mode: "daily",
        puzzleNumber: 12,
        totalScore: 462,
        guesses: [
          { speciesId: "a", meters: 0, score: 100, insideBand: true, distanceMeters: 0 },
          { speciesId: "b", meters: 0, score: 80, insideBand: false, distanceMeters: 190 },
          { speciesId: "c", meters: 0, score: 100, insideBand: true, distanceMeters: 0 },
          { speciesId: "d", meters: 0, score: 40, insideBand: false, distanceMeters: 780 },
          { speciesId: "e", meters: 0, score: 96, insideBand: true, distanceMeters: 0 },
        ],
      },
      "https://biotap-zeta.vercel.app",
    );
    expect(text).toBe(
      ["Wallacea Transect #12 · 462/500", "🟩🟨🟩🟧🟩", "https://biotap-zeta.vercel.app/transect"].join("\n"),
    );
    expect(text).not.toMatch(/snow-leopard|Blue Whale|3,000/i);
  });

  it("labels the live readout with meters and zone", () => {
    expect(formatTransectReadout(3800)).toBe("+3,800 m · High Alpine");
    expect(formatTransectReadout(-650)).toBe("-650 m · Deep Ocean");
    expect(formatTransectReadout(0)).toBe("0 m · Coast");
  });

  it("snaps zone taps to the middle of each named band", () => {
    expect(snapMetersForZone(VERTICAL_ZONES[0]!)).toBe(-2100);
    expect(zoneForMeters(snapMetersForZone(VERTICAL_ZONES[2]!)).shortName).toBe("Coast");
    expect(formatTransectDelta(0, true)).toBe("Spot on!");
    expect(formatTransectDelta(320, false)).toBe("320 m off");
    expect(transectScoreTone(100)).toBe("perfect");
    expect(transectScoreTone(40)).toBe("fair");
  });
});

describe("transect column mapping", () => {
  it("round-trips meters through the piecewise Earth-slice scale", () => {
    for (const meters of [-4000, -700, -40, 0, 80, 1200, 3200, 6000]) {
      expect(Math.abs(unitToMeters(metersToUnit(meters)) - meters)).toBeLessThanOrEqual(10);
    }
    expect(metersToUnit(0)).toBeGreaterThan(0.35);
    expect(metersToUnit(0)).toBeLessThan(0.5);
  });
});
