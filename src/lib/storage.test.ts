import { beforeEach, describe, expect, it } from "vitest";
import type { RunResult } from "@/domain/types";
import { getPlayerKey, loadAtlas, loadRuns, loadStats, retainRuns, upsertRun } from "./storage";

function finishedRun(date: string, score: number, mode: RunResult["mode"] = "daily"): RunResult {
  return {
    id: `${mode}-${date}-${score}`,
    date,
    mode,
    puzzleNumber: 1,
    guesses: Array.from({ length: 5 }, () => ({
      speciesId: "polar-bear",
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 0,
      insideRange: true,
      tappedRealm: "Nearctic" as const,
      baseScore: 100,
      multiplier: 1,
      points: 100,
      percent: 100,
    })),
    totalScore: score,
    maxScore: 1000,
    perfects: 0,
    completedAt: `${date}T12:00:00.000Z`,
  };
}

describe("run persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("preserves the first recorded Daily 5 or archive score on replay", () => {
    upsertRun(finishedRun("2026-12-19", 640, "archive"));
    upsertRun(finishedRun("2026-12-19", 910, "archive"));
    expect(loadRuns()).toHaveLength(1);
    expect(loadRuns()[0]?.totalScore).toBe(640);

    upsertRun(finishedRun("2026-12-24", 700, "daily"));
    upsertRun(finishedRun("2026-12-24", 880, "daily"));
    expect(loadRuns().find((run) => run.date === "2026-12-24")?.totalScore).toBe(700);
  });

  it("keeps daily, archive, and birds history even when other modes exceed the 200 cap", () => {
    const history = [
      finishedRun("2026-09-01", 500, "daily"),
      finishedRun("2026-09-02", 510, "archive"),
      finishedRun("2026-09-03", 520, "birds"),
    ];
    const packs = Array.from({ length: 210 }, (_, index) => finishedRun(`pack-${index}`, 100, "pack"));
    const retained = retainRuns([...packs, ...history]);
    expect(retained.filter((run) => run.mode === "pack")).toHaveLength(200);
    expect(retained.some((run) => run.mode === "daily" && run.date === "2026-09-01")).toBe(true);
    expect(retained.some((run) => run.mode === "archive" && run.date === "2026-09-02")).toBe(true);
    expect(retained.some((run) => run.mode === "birds" && run.date === "2026-09-03")).toBe(true);
  });

  it("recovers from corrupt localStorage instead of throwing or trusting junk", () => {
    window.localStorage.setItem("biotap:v1:runs", "{not-json");
    window.localStorage.setItem("biotap:v1:atlas", JSON.stringify({ polluted: true }));
    window.localStorage.setItem("biotap:v1:stats", JSON.stringify(["nope"]));
    window.localStorage.setItem("biotap:v1:player", "<script>alert(1)</script>");
    expect(loadRuns()).toEqual([]);
    expect(loadAtlas()).toEqual([]);
    expect(loadStats().totalRuns).toBe(0);
    expect(getPlayerKey()).toMatch(/^local-/);
  });
});

