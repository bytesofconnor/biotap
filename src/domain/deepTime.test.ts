import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { addDays } from "./daily";
import { deepTimePool, DEEP_TIME_SPECIES } from "@/data/deepTime";
import {
  DEEP_TIME_FULL_MARKS_KM,
  DEEP_TIME_LEGACY_SPECIES_IDS,
  DEEP_TIME_MAX_SCORE,
  DEEP_TIME_PUBLISHED_THROUGH,
  buildDeepTimeDaily,
  buildDeepTimePractice,
  deepTimeBaseScore,
  deepTimeNoRepeatWindow,
  deepTimeCentroid,
  deepTimeCoastNote,
  deepTimeMapCredit,
  deepTimePhotoToggle,
  deepTimePreGuessCopy,
  deepTimeProfileRows,
  deepTimeShownCredit,
  deepTimeShownImage,
  deepTimeSourcesForPack,
  deepTimeTextSpoils,
  formatDeepTimeEarthLabel,
  formatDeepTimeImageCredit,
  formatDeepTimeShareText,
  scoreDeepTimeGuess,
  validateDeepTimeRun,
} from "./deepTime";

describe("Deep Time scoring", () => {
  const sites = [
    { lng: -110, lat: 45, paleoLng: -70, paleoLat: 50 },
    { lng: -104, lat: 44, paleoLng: -66, paleoLat: 48 },
  ];

  it("awards full marks inside the 150 km zone", () => {
    const scored = scoreDeepTimeGuess({ lng: -70, lat: 50 }, sites, 1);
    expect(scored.distanceKm).toBeLessThan(1);
    expect(scored.baseScore).toBe(100);
    expect(scored.points).toBe(100);
    expect(scored.fullMarks).toBe(true);
  });

  it("uses the Daily 5 decay beyond the 150 km zone", () => {
    expect(deepTimeBaseScore(DEEP_TIME_FULL_MARKS_KM)).toBe(100);
    const beyond = deepTimeBaseScore(DEEP_TIME_FULL_MARKS_KM + 1400);
    expect(beyond).toBe(Math.round(100 * Math.exp(-1)));
    const scored = scoreDeepTimeGuess({ lng: -40, lat: 20 }, sites, 3);
    expect(scored.fullMarks).toBe(false);
    expect(scored.points).toBe(scored.baseScore * 3);
    expect(scored.points).toBeLessThanOrEqual(300);
  });

  it("measures distance in the ancient frame the player sees", () => {
    const paleo = scoreDeepTimeGuess({ lng: -70, lat: 50 }, sites, 1);
    const modernGuess = scoreDeepTimeGuess({ lng: -110, lat: 45 }, sites, 1);
    expect(paleo.fullMarks).toBe(true);
    expect(modernGuess.fullMarks).toBe(false);
  });
});

describe("Deep Time scheduling", () => {
  const pool = deepTimePool();

  it("keeps a 104-species pool and a 19-day no-repeat window", () => {
    expect(DEEP_TIME_SPECIES).toHaveLength(104);
    expect(new Set(DEEP_TIME_SPECIES.map((species) => species.id)).size).toBe(104);
    const recent = DEEP_TIME_SPECIES.filter((species) => species.pack === "recent").length;
    expect(recent).toBe(24);
    expect(deepTimeNoRepeatWindow(40, 7)).toBe(6);
    expect(deepTimeNoRepeatWindow(104, 24)).toBe(19);
    expect(deepTimeNoRepeatWindow(150, 40)).toBe(29);
  });

  it("ships a plate, profile, and at least 3 sites for every species", () => {
    for (const species of DEEP_TIME_SPECIES) {
      expect(species.plate, species.id).toBe(`/deep-time/plates/${species.id}.webp`);
      expect(existsSync(join(process.cwd(), "public", species.plate)), species.id).toBe(true);
      expect(species.sites.length, species.id).toBeGreaterThanOrEqual(3);
      expect(species.siteCount, species.id).toBe(species.sites.length);
      expect(species.profile.sources.length, species.id).toBeGreaterThan(0);
      expect(species.profile.lived, species.id).toBeTruthy();
      expect(species.profile.intro, species.id).toBeTruthy();
      expect(deepTimeShownImage(species, "plate")).toBe(species.plate);
      expect(deepTimeShownCredit(species, "plate")).toEqual(species.plateCredit);
      if (deepTimePhotoToggle(species)) {
        expect(species.derivedFromPhoto).toBe(false);
        expect(species.photo).toBeTruthy();
        expect(deepTimeShownImage(species, "photo")).toBe(species.photo);
        expect(deepTimeShownCredit(species, "photo")).toEqual(species.photoCredit);
        expect(species.photoCredit?.page).not.toBe(species.plateCredit.page);
      } else {
        expect(species.derivedFromPhoto).toBe(true);
        expect(deepTimeShownCredit(species, "photo")).toEqual(species.plateCredit);
      }
    }
  });

  it("keeps pre-guess copy free of place spoilers", () => {
    for (const species of DEEP_TIME_SPECIES) {
      for (const text of [...deepTimePreGuessCopy(species), species.profile.intro ?? ""]) {
        if (!text) continue;
        if (text === species.profile.intro && deepTimeTextSpoils(text, species)) continue;
        expect(deepTimeTextSpoils(text, species), `${species.id}: ${text}`).toBe(false);
      }
      for (const row of deepTimeProfileRows(species, false)) {
        expect(deepTimeTextSpoils(row.value, species), `${species.id} ${row.label}`).toBe(false);
      }
    }
  });

  it("leaves published Deep Time days on the original 40-species pool", () => {
    const pool = deepTimePool();
    const legacy = new Set<string>(DEEP_TIME_LEGACY_SPECIES_IDS);
    for (const date of ["2027-01-01", DEEP_TIME_PUBLISHED_THROUGH]) {
      const day = buildDeepTimeDaily(date, pool);
      expect(day.every((id) => legacy.has(id)), date).toBe(true);
    }
    const later = buildDeepTimeDaily("2027-01-03", pool);
    expect(later).toHaveLength(5);
  });

  it("builds a mixed five-species day with no repeats inside the window", () => {
    const day = buildDeepTimeDaily("2027-01-01", pool);
    expect(day).toHaveLength(5);
    expect(new Set(day).size).toBe(5);
    const packs = day.map((id) => DEEP_TIME_SPECIES.find((species) => species.id === id)?.pack);
    expect(packs).toContain("dinosaurs");
    expect(packs).toContain("ice");
    expect(packs).toContain("recent");

    const minPack = Math.min(
      ...(["dinosaurs", "ice", "recent"] as const).map(
        (pack) => pool.filter((item) => item.pack === pack).length,
      ),
    );
    const window = deepTimeNoRepeatWindow(pool.length, minPack);
    expect(window).toBeGreaterThanOrEqual(19);
    const lastSeen = new Map<string, number>();
    for (let i = 0; i < 60; i++) {
      const date = addDays("2027-01-03", i);
      const ids = buildDeepTimeDaily(date, pool);
      expect(ids).toHaveLength(5);
      expect(new Set(ids).size).toBe(5);
      for (const id of ids) {
        const prev = lastSeen.get(id);
        if (prev != null) expect(i - prev, `${id} on ${date}`).toBeGreaterThan(window);
        lastSeen.set(id, i);
      }
    }
  });

  it("is deterministic and does not rewrite Daily 5 dates", () => {
    expect(buildDeepTimeDaily("2027-01-02", pool)).toEqual(buildDeepTimeDaily("2027-01-02", pool));
    expect(buildDeepTimePractice("ice", "2027-01-02", pool)).toHaveLength(5);
  });

  it("labels the globe with the species age, not the nearest map slice", () => {
    expect(
      formatDeepTimeEarthLabel({ pack: "dinosaurs", ageMa: 75, yearsBackLabel: "75 Ma" }),
    ).toBe("75 million years ago");
    expect(formatDeepTimeEarthLabel({ pack: "ice", ageMa: 0.02, yearsBackLabel: "20 ka" })).toBe(
      "about 20,000 years ago",
    );
    expect(formatDeepTimeImageCredit({ title: "File:Hancock TRex.JPG", artist: "A", license: "CC0", page: "" })).toBe(
      "Hancock TRex · A · CC0",
    );
    const center = deepTimeCentroid([
      { lng: 100, lat: 40 },
      { lng: 110, lat: 44 },
    ]);
    expect(center.lng).toBeGreaterThan(100);
    expect(center.lng).toBeLessThan(110);
  });

  it("cites the map source that matches each era", () => {
    expect(deepTimeCoastNote("76ma")).toContain("Cao et al. 2017");
    expect(deepTimeCoastNote("ice")).toContain("Batchelor et al. 2019");
    expect(deepTimeMapCredit("ice")).toContain("Natural Earth");
    expect(deepTimeSourcesForPack("ice").some((source) => source.includes("Batchelor"))).toBe(true);
    expect(deepTimeSourcesForPack("dinosaurs").some((source) => source.includes("Cao et al. 2017"))).toBe(true);
    expect(DEEP_TIME_SPECIES.every((species) => species.sources.join(" ").includes("Paleobiology Database"))).toBe(true);
    expect(
      DEEP_TIME_SPECIES.filter((species) => species.pack === "ice").every((species) =>
        species.sources.some((source) => source.includes("Batchelor")),
      ),
    ).toBe(true);
  });

  it("keeps share text spoiler-free", () => {
    const text = formatDeepTimeShareText({
      puzzleNumber: 366,
      totalScore: 650,
      percents: [22, 55, 80, 90, 100],
      origin: "https://example.test",
    });
    expect(text).toContain("LOST WORLDS #366");
    expect(text).toContain("650 / 1,000");
    expect(text).not.toMatch(/Tyrannosaurus|dodo|mammoth/i);
    expect(text).toContain("https://example.test/deep-time");
  });

  it("validates Convex result payloads", () => {
    expect(
      validateDeepTimeRun({
        playerKey: "guest:1",
        dateKey: "2027-01-01",
        score: DEEP_TIME_MAX_SCORE,
        maxScore: DEEP_TIME_MAX_SCORE,
        speciesIds: ["a", "b", "c", "d", "e"],
        completedAt: "2027-01-01T12:00:00.000Z",
      }).ok,
    ).toBe(true);
  });
});
