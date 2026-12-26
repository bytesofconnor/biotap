import { describe, expect, it } from "vitest";
import {
  guestClaimAlreadyApplied,
  mergeAtlasEntry,
  shouldKeepExistingOfficialRun,
  unionArchiveRuns,
} from "@/domain/guestMerge";

describe("guest merge", () => {
  it("keeps the higher atlas bestPct and earlier discovery", () => {
    expect(
      mergeAtlasEntry(
        { speciesId: "snow-leopard", bestPct: 70, discoveredAt: "2026-12-20T00:00:00.000Z" },
        { speciesId: "snow-leopard", bestPct: 91, discoveredAt: "2026-12-22T00:00:00.000Z" },
      ),
    ).toEqual({
      speciesId: "snow-leopard",
      bestPct: 91,
      discoveredAt: "2026-12-20T00:00:00.000Z",
    });
  });

  it("never overwrites an official ranked Daily 5 / Birds first finish", () => {
    const official = {
      dateKey: "2026-12-24",
      mode: "daily" as const,
      totalScore: 640,
      roundScores: [80, 80, 80, 80, 80],
      completedAt: "2026-12-24T12:00:00.000Z",
      source: "official" as const,
    };
    expect(shouldKeepExistingOfficialRun(official)).toBe(true);
    expect(
      unionArchiveRuns(
        [official],
        [{ ...official, totalScore: 990, source: "official" }],
      ),
    ).toEqual([official]);
  });

  it("unions archive runs without duplicating the same date and mode", () => {
    const archive = {
      dateKey: "2026-12-20",
      mode: "daily" as const,
      totalScore: 500,
      roundScores: [100, 100, 100, 100, 100],
      completedAt: "2026-12-21T12:00:00.000Z",
      source: "archive" as const,
    };
    expect(unionArchiveRuns([archive], [archive])).toHaveLength(1);
  });

  it("treats a second claim of the same guest key as already applied", () => {
    expect(guestClaimAlreadyApplied(["local-abc"], "local-abc")).toBe(true);
    expect(guestClaimAlreadyApplied(["local-abc"], "local-xyz")).toBe(false);
  });
});
