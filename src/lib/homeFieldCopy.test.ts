import { describe, expect, it } from "vitest";
import {
  formatPlayersToday,
  histogramCurvePoints,
  histogramHasSample,
  isDailyHistogram,
  rankFieldCopy,
  scoreMarkerX,
  smoothCurvePath,
  todayFieldNotes,
} from "./homeFieldCopy";

describe("home field copy", () => {
  it("formats live player counts with grouping separators", () => {
    expect(formatPlayersToday(1284)).toBe("1,284 naturalists so far today");
  });

  it("accepts only a 21-bucket daily histogram", () => {
    expect(isDailyHistogram(Array.from({ length: 21 }, () => 0))).toBe(true);
    expect(isDailyHistogram([1, 2, 3])).toBe(false);
    expect(histogramHasSample(Array.from({ length: 21 }, (_, i) => (i === 4 ? 2 : 0)))).toBe(true);
    expect(histogramHasSample(Array.from({ length: 21 }, () => 0))).toBe(false);
  });

  it("builds a curve and a You marker from real scores", () => {
    const buckets = Array.from({ length: 21 }, (_, i) => (i === 12 ? 9 : 1));
    const points = histogramCurvePoints(buckets, 320, 92);
    expect(points).toHaveLength(21);
    expect(smoothCurvePath(points).startsWith("M ")).toBe(true);
    expect(scoreMarkerX(500, 320)).toBeGreaterThan(scoreMarkerX(100, 320));
  });

  it("keeps witty rank copy tied to real rank ids", () => {
    expect(rankFieldCopy("trail-scribe")).toMatch(/notebook/i);
    expect(rankFieldCopy("field-naturalist")).toMatch(/field guide/i);
  });

  it("builds today's field notes only from real progress", () => {
    expect(
      todayFieldNotes({
        today: "2027-01-01",
        streak: 0,
        lastCompletedDate: null,
        todayScore: null,
        todayPerfects: 0,
        scoreRankTitle: null,
        discoveredToday: 0,
        rankTitle: "Trail Scribe",
      }),
    ).toEqual([]);
    const notes = todayFieldNotes({
      today: "2027-01-01",
      streak: 18,
      lastCompletedDate: "2027-01-01",
      todayScore: 812,
      todayPerfects: 2,
      scoreRankTitle: "Field Naturalist",
      discoveredToday: 3,
      rankTitle: "Canopy Reader",
    });
    expect(notes.map((note) => note.id)).toEqual(["daily-score", "perfects", "discoveries", "streak"]);
    expect(notes[0]?.copy).toContain("812");
  });
});
