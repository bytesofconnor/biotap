import { describe, expect, it } from "vitest";
import { BIRD_SPECIES } from "@/data";
import {
  MAX_CALL_DURATION_MS,
  getBirdCallProfile,
  listBirdCallProfiles,
  profileDurationMs,
} from "./birdAudio";

const NAMED_PRESETS = [
  "northern-cardinal",
  "great-horned-owl",
  "common-loon",
  "bald-eagle",
  "superb-lyrebird",
  "kakapo",
  "emperor-penguin",
  "common-raven",
  "black-capped-chickadee",
  "mourning-dove",
  "barred-owl",
  "wood-thrush",
  "laughing-kookaburra",
  "resplendent-quetzal",
  "eurasian-wren",
  "red-winged-blackbird",
  "common-cuckoo",
  "sandhill-crane",
  "eurasian-hoopoe",
];

describe("bird call profiles", () => {
  it("ships 19 named presets plus catalog birds, all under 5 seconds and gain 0.65", () => {
    for (const id of NAMED_PRESETS) {
      const profile = getBirdCallProfile(id);
      expect(profile.id).toBe(id);
      expect(profile.gain).toBeLessThanOrEqual(0.65);
      expect(profileDurationMs(profile)).toBeLessThan(MAX_CALL_DURATION_MS);
    }
    expect(listBirdCallProfiles().length).toBeGreaterThanOrEqual(19);
  });

  it("gives every catalog bird a distinct profile under the duration bound", () => {
    const signatures = new Set<string>();
    for (const bird of BIRD_SPECIES) {
      const profile = getBirdCallProfile(bird.id, bird.fieldNote.family);
      expect(profileDurationMs(profile)).toBeLessThan(MAX_CALL_DURATION_MS);
      signatures.add(`${profile.callType}:${profile.baseHz}:${profile.cadenceMs}`);
    }
    expect(signatures.size).toBe(BIRD_SPECIES.length);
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
