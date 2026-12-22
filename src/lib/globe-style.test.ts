import { describe, expect, it } from "vitest";
import { GLOBE_STYLE } from "@/lib/globe-style";

describe("offline globe style", () => {
  it("keeps a local NASA Blue Marble raster under the live satellite layers", () => {
    const source = GLOBE_STYLE.sources["offline-earth"];
    expect(source).toMatchObject({
      type: "raster",
      tiles: ["/offline-tiles/{z}/{x}/{y}.webp"],
      tileSize: 256,
      minzoom: 0,
      maxzoom: 4,
    });
    const ids = GLOBE_STYLE.layers.map((layer) => layer.id);
    expect(ids.indexOf("offline-earth")).toBeGreaterThan(ids.indexOf("background"));
    expect(ids.indexOf("offline-earth")).toBeLessThan(ids.indexOf("satellite"));
    expect(GLOBE_STYLE.glyphs).toBeUndefined();
    expect(GLOBE_STYLE.sprite).toBeUndefined();
  });
});
