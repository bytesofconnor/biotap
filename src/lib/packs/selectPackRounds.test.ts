import { describe, expect, it } from "vitest";
import { PRACTICE_PACKS, getPack } from "@/content/practicePacks";
import { SPECIES_CATALOG } from "@/data";
import { packMetaFor } from "@/data/packMembership";
import { applyStreak } from "@/domain/daily";
import { discoverSpecies } from "@/domain/atlas";
import { getBirdCallProfile } from "@/lib/birdAudio";
import { driverForSpecies } from "@/lib/earthForces/drivers";
import { emptyPackStats, recordPackPlay } from "./packStats";
import { packIsPlayable, packPool, selectPackRounds } from "./selectPackRounds";

const DATE = "2026-12-22";

describe("practice pack selection", () => {
  it("T16-1 is deterministic for the same slug, date, and attempt", () => {
    const pack = getPack("island-endemics")!;
    const first = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE });
    for (let i = 0; i < 100; i++) {
      expect(selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE }).speciesIds).toEqual(first.speciesIds);
    }
    const otherDay = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: "2026-12-21" });
    expect(otherDay.speciesIds.join()).not.toBe("");
  });

  it("T16-2 returns five unique pack members", () => {
    for (const pack of PRACTICE_PACKS) {
      const session = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE });
      expect(session.speciesIds).toHaveLength(5);
      expect(new Set(session.speciesIds).size).toBe(5);
      const pool = new Set(packPool(pack, SPECIES_CATALOG).map((species) => species.id));
      expect(session.speciesIds.every((id) => pool.has(id))).toBe(true);
    }
  });

  it("T16-3 respects the difficulty ladder when tiers allow", () => {
    const pack = getPack("alpine-polar")!;
    const session = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE });
    const byId = new Map(SPECIES_CATALOG.map((species) => [species.id, species]));
    const tiers = session.speciesIds.map((id) => byId.get(id)?.packDifficulty);
    const pool = packPool(pack, SPECIES_CATALOG);
    const counts = { 1: 0, 2: 0, 3: 0 };
    for (const species of pool) counts[species.packDifficulty ?? 2] += 1;
    if (counts[1] >= 2 && counts[2] >= 1 && counts[3] >= 2) {
      expect(tiers[0]).toBe(1);
      expect(tiers[1]).toBe(1);
      expect(tiers[2]).toBe(2);
      expect(tiers[3]).toBe(3);
      expect(tiers[4]).toBe(3);
    } else {
      expect(new Set(session.speciesIds).size).toBe(5);
    }
  });

  it("T16-4 replay nonces usually change the session and stay deterministic", () => {
    const pack = getPack("rainforest-canopy")!;
    const baseline = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE, attempt: 0, nonce: 0 });
    let changed = 0;
    for (let nonce = 1; nonce <= 20; nonce++) {
      const replay = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE, attempt: 1, nonce });
      const again = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE, attempt: 1, nonce });
      expect(replay.speciesIds).toEqual(again.speciesIds);
      if (replay.speciesIds.join() !== baseline.speciesIds.join()) changed += 1;
    }
    expect(changed).toBeGreaterThanOrEqual(15);
  });

  it("T16-5 applies diversity constraints when the pool allows", () => {
    const islands = selectPackRounds({
      pack: getPack("island-endemics")!,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
    });
    const islandCounts = new Map<string, number>();
    for (const id of islands.speciesIds) {
      const group = packMetaFor(id, 3, "Mammals").islandGroup ?? id;
      islandCounts.set(group, (islandCounts.get(group) ?? 0) + 1);
    }
    expect([...islandCounts.values()].every((count) => count <= 2)).toBe(true);

    const wallacea = selectPackRounds({
      pack: getPack("wallacea-australasia")!,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
    });
    const sides = wallacea.speciesIds.map((id) => packMetaFor(id, 3, "Mammals").wallaceaSide);
    expect(sides.filter((side) => side === "sunda").length).toBeGreaterThanOrEqual(2);
    expect(sides.filter((side) => side === "wallacea" || side === "sahul").length).toBeGreaterThanOrEqual(2);

    const canopy = selectPackRounds({
      pack: getPack("rainforest-canopy")!,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
    });
    const blocks = new Set(
      canopy.speciesIds.map((id) => packMetaFor(id, 3, "Mammals").rainforestBlock).filter(Boolean),
    );
    expect(blocks.size).toBeGreaterThanOrEqual(3);

    const forces = selectPackRounds({
      pack: getPack("earth-forces")!,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
    });
    const forceDrivers = new Set(
      forces.speciesIds.map((id) => driverForSpecies(SPECIES_CATALOG.find((species) => species.id === id)!).driverId),
    );
    expect(forceDrivers.size).toBeGreaterThanOrEqual(3);

    const songs = selectPackRounds({
      pack: getPack("birdsong-masters")!,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
    });
    const calls = songs.speciesIds.map((id) => {
      const bird = SPECIES_CATALOG.find((species) => species.id === id)!;
      return getBirdCallProfile(id, bird.fieldNote.family).callType;
    });
    for (let i = 1; i < calls.length; i++) {
      expect(calls[i]).not.toBe(calls[i - 1]);
    }
  });

  it("T16-6 pack completion never changes Daily streak state", () => {
    const streak = { current: 4, best: 6, lastCompletedDate: "2026-12-21" };
    const before = { ...streak };
    const pack = getPack("desert-rain-shadow")!;
    const session = selectPackRounds({ pack, corpus: SPECIES_CATALOG, dateISO: DATE });
    let atlas = [] as ReturnType<typeof discoverSpecies>;
    for (const speciesId of session.speciesIds) {
      atlas = discoverSpecies(
        atlas,
        {
          speciesId,
          tap: { lng: 0, lat: 0 },
          usedPhotoHint: false,
          distanceKm: 0,
          insideRange: true,
          tappedRealm: null,
          baseScore: 100,
          multiplier: 1,
          points: 100,
          percent: 100,
        },
        "pack",
        "2026-12-22T00:00:00.000Z",
      );
    }
    const nextStreak = applyStreak(streak, DATE);
    expect(before).toEqual(streak);
    expect(nextStreak).not.toEqual(streak);
    expect(atlas).toHaveLength(5);
  });

  it("T16-7 spoiler guard excludes unfinished Daily species only when seven remain", () => {
    const pack = getPack("birdsong-masters")!;
    const dailyBirds = SPECIES_CATALOG.filter((species) => species.taxon === "Birds")
      .slice(0, 5)
      .map((species) => species.id);
    const guarded = selectPackRounds({
      pack,
      corpus: SPECIES_CATALOG,
      dateISO: DATE,
      excludeSpeciesIds: dailyBirds,
    });
    expect(guarded.speciesIds.every((id) => !dailyBirds.includes(id))).toBe(true);

    const tiny = SPECIES_CATALOG.filter((species) => species.packs?.includes("desert-rain-shadow")).slice(0, 6);
    const desert = getPack("desert-rain-shadow")!;
    const unguarded = selectPackRounds({
      pack: desert,
      corpus: tiny,
      dateISO: DATE,
      excludeSpeciesIds: tiny.slice(0, 2).map((species) => species.id),
    });
    expect(unguarded.speciesIds).toHaveLength(5);
  });

  it("T16-8 birdsong-masters pool is birds only", () => {
    const pool = packPool(getPack("birdsong-masters")!, SPECIES_CATALOG);
    expect(pool.every((species) => species.taxon === "Birds")).toBe(true);
    expect(pool.length).toBeGreaterThanOrEqual(5);
  });

  it("T16-9 pack stats keep the best score and increment plays", () => {
    const first = recordPackPlay(emptyPackStats(), "alpine-polar", 640, DATE);
    const second = recordPackPlay(first, "alpine-polar", 812, DATE);
    expect(second["alpine-polar"].best).toBe(812);
    expect(second["alpine-polar"].plays).toBe(2);
    expect(second["alpine-polar"].completedDates).toEqual([DATE]);
  });

  it("T16-10 every pack has at least five eligible species", () => {
    expect(new Set(PRACTICE_PACKS.map((pack) => pack.slug)).size).toBe(7);
    for (const pack of PRACTICE_PACKS) {
      expect(packIsPlayable(pack, SPECIES_CATALOG), pack.slug).toBe(true);
      expect(packPool(pack, SPECIES_CATALOG).length).toBeGreaterThanOrEqual(5);
    }
    for (const species of SPECIES_CATALOG) {
      for (const slug of species.packs ?? []) {
        expect(PRACTICE_PACKS.some((pack) => pack.slug === slug)).toBe(true);
      }
    }
  });
});
