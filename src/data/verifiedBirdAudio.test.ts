import { describe, expect, it } from "vitest";
import {
  SYNTH_FIELD_SKETCH_CAPTION,
  fallbackOnlyCount,
  getVerifiedBirdAudio,
  isAllowlistedAudioUrl,
  listVerifiedBirdAudio,
  resolveAllowlistedAudioUrl,
  verifiedRecordingCount,
} from "./verifiedBirdAudio";

describe("verified bird audio manifest", () => {
  it("ships 32 verified wild recordings and 10 fallback-only birds with exact credit lines", () => {
    const entries = listVerifiedBirdAudio();
    expect(entries).toHaveLength(42);
    expect(verifiedRecordingCount()).toBe(32);
    expect(fallbackOnlyCount()).toBe(10);

    for (const entry of entries) {
      if (entry.fallbackOnly) {
        expect(entry.audioUrl).toBeNull();
        expect(entry.fallbackReason).toBeTruthy();
        continue;
      }
      expect(entry.audioUrl).toMatch(/^https:\/\//);
      expect(entry.creditLine).toMatch(/^Field recording · .+ · .+ \(.+\)$/);
      expect(entry.attributionUrl).toMatch(/^https:\/\//);
      expect(entry.recordist).toBeTruthy();
      expect(entry.license).toBeTruthy();
    }

    expect(getVerifiedBirdAudio("kakapo")?.creditLine).toBe(
      "Field recording · Department of Conservation (New Zealand) · location not stated (CC BY 4.0)",
    );
    expect(SYNTH_FIELD_SKETCH_CAPTION).toBe("Synthesized field sketch");
  });

  it("allowlists only exact verified URLs and rejects arbitrary proxy targets", () => {
    const cardinal = getVerifiedBirdAudio("northern-cardinal");
    expect(cardinal?.audioUrl).toBeTruthy();
    expect(isAllowlistedAudioUrl(cardinal!.audioUrl!)).toBe(true);
    expect(resolveAllowlistedAudioUrl({ speciesId: "northern-cardinal" })).toBe(cardinal!.audioUrl);
    expect(resolveAllowlistedAudioUrl({ url: "https://evil.example/steal.mp3" })).toBeNull();
    expect(resolveAllowlistedAudioUrl({ speciesId: "secretarybird" })).toBeNull();
    expect(
      resolveAllowlistedAudioUrl({
        speciesId: "northern-cardinal",
        url: "https://upload.wikimedia.org/wikipedia/commons/not-a-real-file.mp3",
      }),
    ).toBeNull();
  });
});
