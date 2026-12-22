import { describe, expect, it } from "vitest";
import { HAPTIC_DIRECT_HIT, HAPTIC_PIN_DROP, hapticPatternForReveal } from "./haptics";

describe("haptic patterns", () => {
  it("uses a short tick on pin drop and a three-beat pulse on Direct Hit", () => {
    expect([...HAPTIC_PIN_DROP]).toEqual([12]);
    expect([...HAPTIC_DIRECT_HIT]).toEqual([18, 40, 28]);
    expect(hapticPatternForReveal("direct-hit")).toEqual([18, 40, 28]);
    expect(hapticPatternForReveal("close")).toBeNull();
    expect(hapticPatternForReveal("far")).toBeNull();
  });
});
