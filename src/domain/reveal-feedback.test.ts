import { describe, expect, it } from "vitest";
import { getRevealFeedback } from "./reveal-feedback";

describe("getRevealFeedback", () => {
  it("marks an inside-range tap as a Direct Hit with emerald celebration", () => {
    expect(getRevealFeedback(100, 0)).toEqual({
      tier: "direct-hit",
      badge: "Direct Hit",
      celebration: "emerald-pulse",
      distanceCopy: "Inside native range",
      sfxCue: "direct-hit",
    });
  });

  it("treats a 100% score as a Direct Hit even if distance is reported", () => {
    const feedback = getRevealFeedback(100, 0.2);
    expect(feedback.tier).toBe("direct-hit");
    expect(feedback.distanceCopy).toBe("Inside native range");
  });

  it("awards Field Pro and gold shimmer for 80–99% close guesses", () => {
    expect(getRevealFeedback(80, 312)).toEqual({
      tier: "close",
      badge: "Field Pro",
      celebration: "gold-shimmer",
      distanceCopy: "312 km from nearest native range",
      sfxCue: "close",
    });
    expect(getRevealFeedback(99, 8.4).badge).toBe("Field Pro");
    expect(getRevealFeedback(99, 8.4).distanceCopy).toBe("8.4 km from nearest native range");
  });

  it("labels mid-range guesses On the Trail", () => {
    expect(getRevealFeedback(40, 1280)).toMatchObject({
      tier: "warm",
      badge: "On the Trail",
      celebration: "none",
      sfxCue: "warm",
    });
    expect(getRevealFeedback(79, 420).tier).toBe("warm");
  });

  it("labels far misses Far Afield with nearest-range copy", () => {
    expect(getRevealFeedback(2, 5431)).toEqual({
      tier: "far",
      badge: "Far Afield",
      celebration: "none",
      distanceCopy: "5,431 km from nearest native range",
      sfxCue: "far",
    });
    expect(getRevealFeedback(39, 2100).tier).toBe("far");
  });
});
