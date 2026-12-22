import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import {
  DEFAULT_CHALLENGER_HANDLE,
  buildRematchToken,
  decodeChallenge,
  encodeChallenge,
  pickRematchSpeciesIds,
  sanitizeHandle,
  versusOutcome,
} from "./challenge";

const SPECIES = [
  "emperor-penguin",
  "snowy-owl",
  "atlantic-puffin",
  "bald-eagle",
  "northern-cardinal",
] as const;

describe("challenge codec", () => {
  it("round-trips a v1 token with species, scores, total, and handle", () => {
    const token = encodeChallenge({
      speciesIds: [...SPECIES],
      roundScores: [100, 80, 64, 42, 10],
      totalScore: 612,
      handle: "River Scout",
      nonce: 7,
    });
    expect(token.startsWith("v1.")).toBe(true);
    expect(token).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
    const decoded = decodeChallenge(token);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.payload.speciesIds).toEqual([...SPECIES]);
    expect(decoded.payload.roundScores).toEqual([100, 80, 64, 42, 10]);
    expect(decoded.payload.totalScore).toBe(612);
    expect(decoded.payload.handle).toBe("River Scout");
    expect(decoded.payload.nonce).toBe(7);
  });

  it("sanitizes handles and falls back to A Naturalist", () => {
    expect(sanitizeHandle("  Ada!!! Lovelace  ")).toBe("Ada Lovelace");
    expect(sanitizeHandle("")).toBe(DEFAULT_CHALLENGER_HANDLE);
    expect(sanitizeHandle("ThisHandleIsWayTooLong")).toHaveLength(16);
    const token = encodeChallenge({
      speciesIds: [...SPECIES],
      roundScores: [1, 2, 3, 4, 5],
      totalScore: 15,
    });
    const decoded = decodeChallenge(token);
    expect(decoded.ok && decoded.payload.handle).toBe(DEFAULT_CHALLENGER_HANDLE);
  });

  it("rejects malformed, truncated, and out-of-range tokens without throwing", () => {
    const bad = [
      "",
      "not-a-token",
      "v2.abcd",
      "v1.%%%%",
      "v1.abc",
      encodeChallenge({
        speciesIds: [...SPECIES],
        roundScores: [10, 10, 10, 10, 10],
        totalScore: 50,
      }).slice(0, 8),
    ];
    for (const token of bad) {
      expect(() => decodeChallenge(token)).not.toThrow();
      expect(decodeChallenge(token).ok).toBe(false);
    }

    const tampered = encodeChallenge({
      speciesIds: [...SPECIES],
      roundScores: [10, 10, 10, 10, 10],
      totalScore: 50,
    });
    const payload = JSON.parse(
      Buffer.from(tampered.slice(3).replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"),
    ) as { s: number[] };
    payload.s[0] = 140;
    const corrupt = `v1.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
    expect(decodeChallenge(corrupt).ok).toBe(false);
  });

  it("builds a rematch with a fresh species set and the player's scores", () => {
    const catalogIds = SPECIES_CATALOG.map((species) => species.id);
    const previous: string[] = [...SPECIES];
    const first = pickRematchSpeciesIds(catalogIds, previous, 11);
    const second = pickRematchSpeciesIds(catalogIds, previous, 12);
    expect(first).toHaveLength(5);
    expect(new Set(first).size).toBe(5);
    expect(first.every((id) => !previous.includes(id))).toBe(true);
    expect(first.join()).not.toBe(second.join());

    const token = buildRematchToken({
      catalogIds,
      previousSpeciesIds: previous,
      roundScores: [90, 80, 70, 60, 50],
      totalScore: 700,
      nonce: 99,
    });
    const decoded = decodeChallenge(token);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.payload.speciesIds).toEqual(pickRematchSpeciesIds(catalogIds, previous, 99));
    expect(decoded.payload.speciesIds.every((id) => !previous.includes(id))).toBe(true);
    expect(decoded.payload.roundScores).toEqual([90, 80, 70, 60, 50]);
    expect(decoded.payload.totalScore).toBe(700);
    expect(decoded.payload.nonce).toBe(99);
  });

  it("labels head-to-head outcomes", () => {
    expect(versusOutcome(812, 744).label).toBe("YOU WIN +68");
    expect(versusOutcome(500, 500).label).toBe("TIE GAME");
    expect(versusOutcome(400, 442).label).toBe("OUTSCORED BY 42");
  });
});
