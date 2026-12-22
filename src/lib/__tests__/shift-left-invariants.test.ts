import { describe, expect, it } from "vitest";
import { BIRD_SPECIES, SPECIES_CATALOG } from "@/data";
import { listVerifiedBirdAudio, playbackCandidates } from "@/data/verifiedBirdAudio";
import { addDays, buildDailyPuzzle } from "@/domain/daily";
import { habitatElevationHint } from "@/domain/hints";
import { isCleanRangeGeometry, rangeGeometryIssues } from "@/domain/range-geometry";
import { findSpoilerTokens } from "@/domain/spoiler";
import { fieldRecordingCreditForReveal } from "@/lib/birdCredit";

const ALLOWED_AUDIO_HOST = /^https:\/\/(upload\.wikimedia\.org\/wikipedia\/commons\/|static\.inaturalist\.org\/)/;

describe("shift-left data and gameplay invariants", () => {
  it("keeps every pre-reveal clue, habitat hint, and Birds Mode credit free of place spoilers", () => {
    for (const species of SPECIES_CATALOG) {
      expect(findSpoilerTokens(species.fieldHook), `${species.id} clue`).toEqual([]);
      expect(findSpoilerTokens(habitatElevationHint(species)), `${species.id} habitat hint`).toEqual([]);
    }

    for (const bird of BIRD_SPECIES) {
      const captions = new Set<string>();
      for (const candidate of playbackCandidates(bird.id)) captions.add(candidate.creditLine);
      for (const caption of captions) {
        const masked = fieldRecordingCreditForReveal(bird.id, false, caption) ?? "";
        expect(findSpoilerTokens(masked), `${bird.id} masked credit`).toEqual([]);
      }
    }
  });

  it("keeps every species range a closed, bounded, simple, non-zero GeoJSON polygon", () => {
    expect(SPECIES_CATALOG.length).toBeGreaterThanOrEqual(100);
    for (const species of SPECIES_CATALOG) {
      expect(["Polygon", "MultiPolygon"]).toContain(species.range.type);
      const issues = rangeGeometryIssues(species.range);
      expect(issues, `${species.id}: ${issues.map((issue) => issue.reason).join("; ")}`).toEqual([]);
      expect(isCleanRangeGeometry(species.range)).toBe(true);
    }
  });

  it("keeps bird audio on allowlisted hosts or explicit fallback, with provenance on every species", () => {
    for (const entry of listVerifiedBirdAudio()) {
      if (entry.fallbackOnly) {
        expect(entry.fallbackReason, `${entry.id} fallback reason`).toBeTruthy();
        continue;
      }
      expect(entry.audioUrl, `${entry.id} audio URL`).toMatch(ALLOWED_AUDIO_HOST);
      for (const alternate of entry.alternates ?? []) {
        expect(alternate.audioUrl, `${entry.id} alternate audio URL`).toMatch(ALLOWED_AUDIO_HOST);
      }
    }

    for (const species of SPECIES_CATALOG) {
      expect(species.provenanceLabel?.trim(), `${species.id} provenance`).toBeTruthy();
    }
  });

  it("builds fair Daily 5 puzzles across 30 consecutive dates", () => {
    let date = "2026-12-01";
    for (let i = 0; i < 30; i += 1) {
      for (const mode of ["daily", "birds"] as const) {
        const puzzle = buildDailyPuzzle(SPECIES_CATALOG, date, mode);
        const ids = puzzle.rounds.map((round) => round.speciesId);
        const species = ids.map((id) => SPECIES_CATALOG.find((entry) => entry.id === id)!);
        const difficulties = puzzle.rounds.map((round) => round.difficulty);
        expect(new Set(ids).size, `${mode} ${date} unique`).toBe(5);
        expect(difficulties.every((tier, index) => index === 0 || tier >= difficulties[index - 1]!)).toBe(true);
        expect(new Set(species.map((entry) => entry.realm)).size, `${mode} ${date} realms`).toBeGreaterThanOrEqual(3);
      }
      date = addDays(date, 1);
    }
  });
});
