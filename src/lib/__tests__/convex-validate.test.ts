import { describe, expect, it } from "vitest";
import {
  assertDateKey,
  assertGroupName,
  assertInviteCode,
  assertLatLng,
  assertPlayerKey,
  assertSpeciesId,
} from "../../../convex/lib/validate";

describe("convex input validators", () => {
  it("accepts well-formed identifiers", () => {
    expect(assertPlayerKey("local-player-1")).toBe("local-player-1");
    expect(assertSpeciesId("snow-leopard")).toBe("snow-leopard");
    expect(assertDateKey("2026-12-24")).toBe("2026-12-24");
    expect(assertInviteCode("abcd2345")).toBe("ABCD2345");
    expect(assertGroupName("  Dawn   Chorus ")).toBe("Dawn Chorus");
  });

  it("rejects malformed identifiers and coordinates", () => {
    expect(() => assertPlayerKey("bad key")).toThrow(/playerKey/);
    expect(() => assertSpeciesId("Snow_Leopard")).toThrow(/speciesId/);
    expect(() => assertDateKey("2026-02-29")).toThrow(/dateKey/);
    expect(() => assertInviteCode("!!!!!!!!")).toThrow(/invite/);
    expect(() => assertGroupName("x".repeat(41))).toThrow(/group name/);
    expect(() => assertLatLng(120, 0)).toThrow(/lat\/lng/);
  });
});
