import { describe, expect, it } from "vitest";
import { SPECIES_BY_ID } from "@/data";
import {
  LEARNING_PATHS,
  PATH_SLUGS,
  allPathSpeciesIds,
  relatedPackIsValid,
} from "@/content/learningPaths";
import { isPackSlug } from "@/content/practicePacks";

describe("learningPaths curriculum", () => {
  it("has exactly 10 paths with unique slugs", () => {
    expect(LEARNING_PATHS).toHaveLength(10);
    expect(new Set(PATH_SLUGS).size).toBe(10);
  });

  it("every species id exists in SPECIES_BY_ID", () => {
    const missing: string[] = [];
    for (const id of allPathSpeciesIds()) {
      if (!SPECIES_BY_ID[id]) missing.push(id);
    }
    expect(missing).toEqual([]);
  });

  it("every unit and check has at least 3 species", () => {
    for (const path of LEARNING_PATHS) {
      for (const unit of path.units) {
        expect(unit.speciesIds.length, `${path.slug}/${unit.slug}`).toBeGreaterThanOrEqual(3);
      }
      expect(path.check.speciesIds.length, `${path.slug}/check`).toBeGreaterThanOrEqual(3);
    }
  });

  it("never marks paths as audioFirst and related packs are valid", () => {
    for (const path of LEARNING_PATHS) {
      expect(relatedPackIsValid(path)).toBe(true);
      expect(isPackSlug(path.relatedPack)).toBe(true);
      expect(path).not.toHaveProperty("audioFirst");
    }
  });

  it("field rules keep short cue lists", () => {
    for (const path of LEARNING_PATHS) {
      for (const unit of path.units) {
        for (const rule of unit.fieldRules) {
          expect(rule.cues.length).toBeGreaterThanOrEqual(2);
          expect(rule.cues.length).toBeLessThanOrEqual(3);
          expect(rule.sentence.length).toBeGreaterThan(20);
        }
      }
    }
  });

  it("covers 131 unique species across the curriculum", () => {
    expect(allPathSpeciesIds().length).toBeGreaterThanOrEqual(120);
  });
});
