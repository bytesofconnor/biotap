import { describe, expect, it } from "vitest";
import { distanceTier, formatShareKm, shareDotForDistance } from "./shareDistance";

describe("share distance telemetry", () => {
  it("maps kilometre misses onto spoiler-free tiers", () => {
    expect(distanceTier(12)).toBe("PINPOINT");
    expect(distanceTier(86)).toBe("PINPOINT");
    expect(distanceTier(640)).toBe("CLOSE");
    expect(distanceTier(2410)).toBe("NEAR");
    expect(distanceTier(4000)).toBe("FAR");
    expect(shareDotForDistance(12)).toBe("🟢");
    expect(shareDotForDistance(640)).toBe("🟡");
    expect(formatShareKm(2410)).toBe("2,410 km");
  });
});
