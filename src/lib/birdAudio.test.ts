import { describe, expect, it } from "vitest";
import { BIRDS_MODE_SPECIES } from "@/data";
import {
  MAX_CALL_DURATION_MS,
  getBirdCallProfile,
  listBirdCallProfiles,
  profileDurationMs,
} from "./birdAudio";

const NAMED_PRESETS = BIRDS_MODE_SPECIES.map((bird) => bird.id);

describe("bird call profiles", () => {
  it("ships a named preset for every catalog bird, all under 5 seconds and gain 0.65", () => {
    for (const id of NAMED_PRESETS) {
      const profile = getBirdCallProfile(id);
      expect(profile.id).toBe(id);
      expect(profile.gain).toBeLessThanOrEqual(0.65);
      expect(profileDurationMs(profile)).toBeLessThan(MAX_CALL_DURATION_MS);
    }
    const namedIds = new Set(listBirdCallProfiles().map((profile) => profile.id));
    expect(BIRDS_MODE_SPECIES.every((bird) => namedIds.has(bird.id))).toBe(true);
    expect(listBirdCallProfiles().length).toBeGreaterThanOrEqual(BIRDS_MODE_SPECIES.length);
  });

  it("gives every catalog bird a distinct profile under the duration bound", () => {
    const signatures = new Set<string>();
    for (const bird of BIRDS_MODE_SPECIES) {
      const profile = getBirdCallProfile(bird.id, bird.fieldNote.family);
      expect(profileDurationMs(profile)).toBeLessThan(MAX_CALL_DURATION_MS);
      signatures.add(`${profile.callType}:${profile.baseHz}:${profile.cadenceMs}`);
    }
    expect(signatures.size).toBe(BIRDS_MODE_SPECIES.length);
  });

  it("falls back deterministically with a pitch offset so unknown birds are not identical beeps", () => {
    const first = getBirdCallProfile("mystery-warbler", "Parulidae");
    const second = getBirdCallProfile("mystery-warbler", "Parulidae");
    const other = getBirdCallProfile("other-warbler", "Parulidae");
    expect(first).toEqual(second);
    expect(first.baseHz).not.toBe(other.baseHz);
    expect(profileDurationMs(first)).toBeLessThan(MAX_CALL_DURATION_MS);
  });
});
