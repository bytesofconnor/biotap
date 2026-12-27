import { describe, expect, it } from "vitest";
import { ATLAS_HIT_SLOP_PX, atlasHitsNearTap, resolveAtlasTap } from "./atlasHit";

describe("atlas hit targets", () => {
  const tap = { x: 100, y: 100 };

  it("uses a 44px thumb slop around the tap", () => {
    expect(ATLAS_HIT_SLOP_PX).toBe(22);
    expect(atlasHitsNearTap([{ id: "near", x: 121, y: 100 }], tap)).toHaveLength(1);
    expect(atlasHitsNearTap([{ id: "far", x: 123, y: 100 }], tap)).toHaveLength(0);
  });

  it("picks the nearest species by Euclidean screen distance", () => {
    const result = resolveAtlasTap(
      [
        { id: "farther", x: 112, y: 100 },
        { id: "nearer", x: 104, y: 103 },
      ],
      tap,
    );
    expect(result).toEqual({ kind: "cluster", ids: ["nearer", "farther"] });
    expect(
      resolveAtlasTap(
        [
          { id: "only", x: 108, y: 100 },
          { id: "outside", x: 140, y: 100 },
        ],
        tap,
      ),
    ).toEqual({ kind: "species", id: "only" });
  });

  it("returns none when every dot sits outside the tap radius", () => {
    expect(resolveAtlasTap([{ id: "kea", x: 160, y: 160 }], tap)).toEqual({ kind: "none" });
  });
});
