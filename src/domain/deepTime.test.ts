import { describe, expect, it } from "vitest";
import { deepTimePool, DEEP_TIME_SPECIES } from "@/data/deepTime";
import {
  DEEP_TIME_FULL_MARKS_KM,
  DEEP_TIME_MAX_SCORE,
  buildDeepTimeDaily,
  buildDeepTimePractice,
  deepTimeBaseScore,
  deepTimeNoRepeatWindow,
  deepTimeCentroid,
  deepTimeCoastNote,
  deepTimeMapCredit,
  deepTimeSourcesForPack,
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

  it("keeps a 40-species pool and an 8-day no-repeat window", () => {
    expect(DEEP_TIME_SPECIES).toHaveLength(40);
    expect(deepTimeNoRepeatWindow(40, 7)).toBe(6);
    expect(deepTimeNoRepeatWindow(150, 40)).toBe(30);
  });

  it("builds a mixed five-species day with no repeats inside the window", () => {
    const day = buildDeepTimeDaily("2027-01-01", pool);
    expect(day).toHaveLength(5);
    expect(new Set(day).size).toBe(5);
    const packs = day.map((id) => DEEP_TIME_SPECIES.find((species) => species.id === id)?.pack);
    expect(packs).toContain("dinosaurs");
    expect(packs).toContain("ice");
    expect(packs).toContain("recent");

    const window = deepTimeNoRepeatWindow(pool.length, 7);
    const lastSeen = new Map<string, number>();
    for (let i = 0; i < window + 3; i++) {
      const date = `2027-01-${String(i + 1).padStart(2, "0")}`;
      const ids = buildDeepTimeDaily(date, pool);
      for (const id of ids) {
        const prev = lastSeen.get(id);
        if (prev != null) expect(i - prev).toBeGreaterThan(window);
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
