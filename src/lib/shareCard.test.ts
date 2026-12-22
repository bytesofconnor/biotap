import { describe, expect, it } from "vitest";
import { defaultShareFormat, shareCardSize } from "./shareCard";

describe("share card layout", () => {
  it("defaults to portrait on mobile and landscape on desktop", () => {
    expect(defaultShareFormat(390)).toBe("portrait");
    expect(defaultShareFormat(1440)).toBe("landscape");
  });

  it("uses the requested canvas sizes", () => {
    expect(shareCardSize("portrait")).toEqual({ width: 1080, height: 1350 });
    expect(shareCardSize("landscape")).toEqual({ width: 1200, height: 630 });
  });
});
