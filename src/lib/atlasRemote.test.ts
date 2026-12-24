import { describe, expect, it } from "vitest";
import { parseAtlasWritePayload, toRemoteAtlasEntry } from "./atlasRemote";

describe("atlas remote payload", () => {
  it("accepts the offline atlas entry shape", () => {
    const parsed = parseAtlasWritePayload({
      playerKey: "local-abc",
      entry: {
        speciesId: "snow-leopard",
        discoveredAt: "2026-12-22T12:00:00.000Z",
        bestPercent: 88,
        bestPoints: 88,
        timesSeen: 2,
        lastMode: "daily",
      },
    });
    expect(parsed?.entry.bestPercent).toBe(88);
  });

  it("maps pack and challenge modes for Convex", () => {
    expect(
      toRemoteAtlasEntry({
        speciesId: "snow-leopard",
        discoveredAt: "2026-12-22T12:00:00.000Z",
        bestPercent: 70,
        bestPoints: 70,
        timesSeen: 1,
        lastMode: "challenge",
      })?.lastMode,
    ).toBe("endless");
  });

  it("rejects out-of-bounds scores", () => {
    expect(
      parseAtlasWritePayload({
        playerKey: "local-abc",
        entry: {
          speciesId: "snow-leopard",
          discoveredAt: "2026-12-22T12:00:00.000Z",
          bestPercent: -1,
          bestPoints: 10,
          timesSeen: 1,
          lastMode: "daily",
        },
      }),
    ).toBeNull();
  });
});
