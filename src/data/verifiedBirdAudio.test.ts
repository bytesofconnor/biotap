import { describe, expect, it } from "vitest";
import {
  fallbackOnlyCount,
  getVerifiedBirdAudio,
  hasBirdModeRecording,
  isAllowlistedAudioUrl,
  listVerifiedBirdAudio,
  resolveAllowlistedAudioUrl,
  verifiedRecordingCount,
} from "./verifiedBirdAudio";
import { BIRDS_MODE_SPECIES } from "./species";

describe("verified bird audio manifest", () => {
  it("ships local MP3 field recordings and zero Birds Mode synth fallbacks", () => {
    const entries = listVerifiedBirdAudio();
    expect(entries.length).toBeGreaterThanOrEqual(80);
    expect(verifiedRecordingCount()).toBe(entries.length);
    expect(fallbackOnlyCount()).toBe(0);

    for (const entry of entries) {
      expect(entry.fallbackOnly).toBe(false);
      expect(entry.localPath).toBe(`/audio/birds/${entry.id}.mp3`);
      expect(entry.audioUrl).toBe(entry.localPath);
      expect(entry.mimeType).toBe("audio/mpeg");
      expect(entry.creditLine).toMatch(/^Field recording · .+ · .+ \(.+\)$/);
      expect(entry.attributionUrl).toMatch(/^https:\/\//);
      expect(entry.recordist).toBeTruthy();
      expect(entry.license).toBeTruthy();
    }

    expect(getVerifiedBirdAudio("kakapo")?.creditLine).toBe(
      "Field recording · Department of Conservation · location not stated (CC BY 4.0)",
    );
    expect(getVerifiedBirdAudio("wrybill")?.creditLine).toContain("Manawatū Estuary, Foxton Beach, New Zealand");
    expect(BIRDS_MODE_SPECIES.every((bird) => hasBirdModeRecording(bird.id))).toBe(true);
    expect(BIRDS_MODE_SPECIES.some((bird) => bird.id === "california-condor")).toBe(false);
    expect(BIRDS_MODE_SPECIES.some((bird) => bird.id === "stellers-sea-eagle")).toBe(false);
  });

  it("allowlists only exact local MP3 paths and rejects arbitrary proxy targets", () => {
    const cardinal = getVerifiedBirdAudio("northern-cardinal");
    expect(cardinal?.localPath).toBe("/audio/birds/northern-cardinal.mp3");
    expect(isAllowlistedAudioUrl(cardinal!.localPath!)).toBe(true);
    expect(resolveAllowlistedAudioUrl({ speciesId: "northern-cardinal" })).toBe(cardinal!.localPath);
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
