import { describe, expect, it } from "vitest";
import { getRevealFeedback } from "./reveal-feedback";
import type { RangeGeoJSON } from "./types";

const square: RangeGeoJSON = {
  type: "Polygon",
  coordinates: [
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ],
};

describe("getRevealFeedback", () => {
  it("marks an inside-range tap as a Bullseye with emerald celebration", () => {
    expect(getRevealFeedback(100, 0)).toMatchObject({
      tier: "bullseye",
      badge: "Bullseye",
      celebration: "emerald-pulse",
      distanceCopy: "Inside native range",
      directionCopy: "inside native range",
      sfxCue: "direct-hit",
      pointsClass: "text-[var(--accent-emerald)]",
    });
  });

  it("treats a 100% score as a Bullseye even if distance is reported", () => {
    const feedback = getRevealFeedback(100, 0.2);
    expect(feedback.tier).toBe("bullseye");
    expect(feedback.distanceCopy).toBe("Inside native range");
  });

  it("awards Very Close and gold shimmer for 70–89% guesses", () => {
    expect(getRevealFeedback(80, 312)).toMatchObject({
      tier: "great",
      badge: "Very Close",
      celebration: "gold-shimmer",
      sfxCue: "close",
    });
    expect(getRevealFeedback(70, 80).tier).toBe("great");
  });

  it("labels mid-range guesses Close or Warm", () => {
    expect(getRevealFeedback(45, 1280).tier).toBe("close");
    expect(getRevealFeedback(20, 420).tier).toBe("warm");
  });

  it("never paints a 0% miss with emerald points", () => {
    const feedback = getRevealFeedback(0, 7943, { lng: 80, lat: -20 }, square);
    expect(feedback.tier).toBe("miss");
    expect(feedback.badge).toBe("Miss");
    expect(feedback.pointsClass).not.toContain("emerald");
    expect(feedback.distanceCopy).toMatch(/7,943 km/);
    expect(feedback.directionCopy).toMatch(/range is /);
  });

  it("tells the player the range is east when the pin sits due west of the box", () => {
    const feedback = getRevealFeedback(33, 1167, { lng: -8, lat: 5 }, square);
    expect(feedback.directionCopy).toBe("range is east");
    expect(feedback.distanceCopy).toBe("1,167 km · range is east");
    expect(feedback.directionCopy).not.toMatch(/west of range/);
  });
});
