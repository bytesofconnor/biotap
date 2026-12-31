import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import {
  SPECIES_WHY_HERE_DRIVER,
  WHY_HERE_DRIVER_IDS,
  WHY_HERE_DRIVERS,
  buildWhyHereRound,
  formatInstinctSeal,
  instinctSealFromGuesses,
  whyHereDistractorPool,
  whyHereDriverForSpecies,
  whyHereQuestion,
  whyHereSeed,
} from "./whyHereQuiz";

describe("Why Here nature drivers", () => {
  it("maps all 150 catalog species onto the 12 plain-English drivers", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(150);
    expect(WHY_HERE_DRIVER_IDS).toHaveLength(12);
    expect(Object.keys(SPECIES_WHY_HERE_DRIVER)).toHaveLength(SPECIES_CATALOG.length);

    const used = new Set<string>();
    for (const species of SPECIES_CATALOG) {
      const driver = whyHereDriverForSpecies(species.id);
      expect(WHY_HERE_DRIVER_IDS).toContain(driver.id);
      expect(driver.title.split(" ").filter((word) => word !== "&").length).toBeGreaterThanOrEqual(2);
      expect(driver.title.split(" ").filter((word) => word !== "&").length).toBeLessThanOrEqual(4);
      expect(driver.cue.length).toBeGreaterThan(12);
      expect(SPECIES_WHY_HERE_DRIVER[species.id]).toBe(driver.id);
      used.add(driver.id);
      expect(species.whyHere.length).toBeGreaterThan(20);
    }
    expect(used.size).toBe(12);
    expect(whyHereDriverForSpecies("snow-leopard").id).toBe("high-altitude-cliffs");
    expect(whyHereDriverForSpecies("emperor-penguin").id).toBe("stable-polar-sea-ice");
    expect(whyHereDriverForSpecies("kakapo").id).toBe("ancient-island-isolation");
    expect(whyHereDriverForSpecies("harpy-eagle").id).toBe("dense-rainforest-canopy");
    expect(whyHereDriverForSpecies("bar-tailed-godwit").id).toBe("seasonal-flyways");
    expect(whyHereDriverForSpecies("komodo-dragon").id).toBe("biogeographic-crossroads");
  });

  it("always offers 3 unique options with exactly one correct driver", () => {
    for (const species of SPECIES_CATALOG) {
      const round = buildWhyHereRound({ species, date: "2026-12-26", mode: "daily" });
      expect(round.options).toHaveLength(3);
      expect(new Set(round.options.map((option) => option.id)).size).toBe(3);
      expect(round.options.filter((option) => option.correct)).toHaveLength(1);
      expect(round.options.find((option) => option.correct)?.id).toBe(round.correctId);
      expect(round.question).toBe(whyHereQuestion(species.commonName));
      expect(buildWhyHereRound({ species, date: "2026-12-26", mode: "daily", insideRange: false }).question).toBe(
        whyHereQuestion(species.commonName, false),
      );
      const pool = whyHereDistractorPool(round.correctId);
      for (const option of round.options) {
        if (!option.correct) expect(pool).toContain(option.id);
      }
    }
  });

  it("is deterministic for a given date and species, including shuffle order", () => {
    const snow = SPECIES_CATALOG.find((species) => species.id === "snow-leopard")!;
    const first = buildWhyHereRound({ species: snow, date: "2026-12-26", mode: "daily" });
    const second = buildWhyHereRound({ species: snow, date: "2026-12-26", mode: "daily" });
    expect(second).toEqual(first);
    expect(first.seed).toBe("2026-12-26:snow-leopard");

    const otherDay = buildWhyHereRound({ species: snow, date: "2026-12-25", mode: "daily" });
    expect(otherDay.seed).not.toBe(first.seed);

    const noDate = buildWhyHereRound({ species: snow, mode: "pack" });
    expect(noDate.seed).toBe(whyHereSeed({ speciesId: "snow-leopard", mode: "pack" }));
    expect(buildWhyHereRound({ species: snow, mode: "pack" })).toEqual(noDate);
  });

  it("keeps driver titles short and jargon-free", () => {
    for (const id of WHY_HERE_DRIVER_IDS) {
      const driver = WHY_HERE_DRIVERS[id];
      expect(driver.title).not.toMatch(/Wallace|Gondwana|allopatric/i);
      expect(driver.cue).not.toMatch(/biome|endemism|allopatric/i);
    }
  });
});

describe("Field Instinct Seal", () => {
  it("counts correct answers out of the run and stays hidden until Beat 2 is answered", () => {
    expect(formatInstinctSeal([{}, {}, {}, {}, {}])).toBeNull();
    expect(
      formatInstinctSeal([
        { whyHereOutcome: "skipped" },
        { whyHereOutcome: "skipped" },
        { whyHereOutcome: "skipped" },
        { whyHereOutcome: "skipped" },
        { whyHereOutcome: "skipped" },
      ]),
    ).toBeNull();
    expect(
      instinctSealFromGuesses([
        { whyHereOutcome: "correct" },
        { whyHereOutcome: "wrong" },
        { whyHereOutcome: "correct" },
        { whyHereOutcome: "skipped" },
        { whyHereOutcome: "correct" },
      ]),
    ).toEqual({ answered: 4, correct: 3, total: 5, played: true });
    expect(
      formatInstinctSeal([
        { whyHereOutcome: "correct" },
        { whyHereOutcome: "correct" },
        { whyHereOutcome: "wrong" },
        { whyHereOutcome: "correct" },
        { whyHereOutcome: "skipped" },
      ]),
    ).toBe("3/5 Instinct");
  });
});
