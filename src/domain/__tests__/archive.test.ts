import { describe, expect, it } from "vitest";
import {
  ARCHIVE_START_DATE,
  archiveDays,
  calendarDayStatus,
  calendarMonthCells,
  clampArchiveMonth,
  dailyDateIssue,
  findDailyHistoryRun,
  isPlayableDailyDate,
  playHrefForDate,
  shouldApplyLiveStreak,
} from "../archive";
import { applyStreak } from "../daily";
import type { RunResult } from "../types";

function run(date: string, score: number, mode: RunResult["mode"] = "daily", guesses = 5): RunResult {
  return {
    id: `${mode}-${date}`,
    date,
    mode,
    puzzleNumber: 1,
    guesses: Array.from({ length: guesses }, () => ({
      speciesId: "polar-bear",
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 0,
      insideRange: true,
      tappedRealm: "Nearctic",
      baseScore: 100,
      multiplier: 1,
      points: 100,
      percent: 100,
    })),
    totalScore: score,
    maxScore: 1000,
    perfects: 0,
    completedAt: `${date}T00:00:00.000Z`,
  };
}

describe("prior day archive", () => {
  it("lists the last 7 days with completion and saved scores", () => {
    const days = archiveDays("2026-12-22", [run("2026-12-21", 640), run("2026-12-19", 120, "daily", 2)]);
    expect(days).toHaveLength(7);
    expect(days[0]).toMatchObject({ date: "2026-12-21", completed: true, score: 640, caughtUpLater: false });
    expect(days[2]).toMatchObject({ date: "2026-12-19", completed: false, score: null });
    expect(days[6]?.date).toBe("2026-12-15");
  });

  it("matches archive-mode completions as well as live daily runs", () => {
    const days = archiveDays("2026-12-22", [run("2026-12-21", 710, "archive")]);
    expect(days[0]).toMatchObject({ date: "2026-12-21", completed: true, score: 710, caughtUpLater: true });
    expect(findDailyHistoryRun([run("2026-12-21", 710, "archive")], "2026-12-21")?.totalScore).toBe(710);
  });
});

describe("archive date bounds", () => {
  it("rejects future dates and dates before the archive start", () => {
    expect(dailyDateIssue("2026-12-25", "2026-12-24")).toBe("future");
    expect(dailyDateIssue("2026-08-31", "2026-12-24")).toBe("before-start");
    expect(dailyDateIssue("2026-13-01", "2026-12-24")).toBe("invalid");
    expect(dailyDateIssue("not-a-date", "2026-12-24")).toBe("invalid");
    expect(isPlayableDailyDate("2026-09-01", "2026-12-24")).toBe(true);
    expect(isPlayableDailyDate("2026-12-24", "2026-12-24")).toBe(true);
    expect(ARCHIVE_START_DATE).toBe("2026-09-01");
  });

  it("clamps calendar months between the archive start and the current month", () => {
    expect(clampArchiveMonth("2026-08", "2026-12-24")).toBe("2026-09");
    expect(clampArchiveMonth("2027-01", "2026-12-24")).toBe("2026-12");
    expect(calendarMonthCells("2026-09")[0]?.date).toBe("2026-08-30");
  });
});

describe("calendar status and streak rules", () => {
  it("labels live play, catch-up, today, and unplayed days", () => {
    const runs = [run("2026-12-20", 500, "daily"), run("2026-12-21", 620, "archive"), run("2026-12-24", 800, "daily")];
    expect(calendarDayStatus("2026-08-31", "2026-12-24", runs)).toBe("before-start");
    expect(calendarDayStatus("2026-12-25", "2026-12-24", runs)).toBe("future");
    expect(calendarDayStatus("2026-12-20", "2026-12-24", runs)).toBe("live-played");
    expect(calendarDayStatus("2026-12-21", "2026-12-24", runs)).toBe("caught-up");
    expect(calendarDayStatus("2026-12-22", "2026-12-24", runs)).toBe("unplayed");
    expect(calendarDayStatus("2026-12-24", "2026-12-24", runs)).toBe("today-played");
    expect(calendarDayStatus("2026-12-23", "2026-12-23", [])).toBe("today-unplayed");
  });

  it("never applies a live streak for archive or practice finishes", () => {
    expect(shouldApplyLiveStreak("daily", "2026-12-24", "2026-12-24", false)).toBe(true);
    expect(shouldApplyLiveStreak("archive", "2026-12-21", "2026-12-24", false)).toBe(false);
    expect(shouldApplyLiveStreak("daily", "2026-12-24", "2026-12-24", true)).toBe(false);
    const before = { current: 4, best: 6, lastCompletedDate: "2026-12-23" };
    expect(applyStreak(before, "2026-12-21")).toEqual({ current: 1, best: 6, lastCompletedDate: "2026-12-21" });
    expect(before).toEqual({ current: 4, best: 6, lastCompletedDate: "2026-12-23" });
  });

  it("builds play and practice URLs", () => {
    expect(playHrefForDate("2026-12-24", "2026-12-24")).toBe("/play/daily");
    expect(playHrefForDate("2026-12-19", "2026-12-24")).toBe("/play/daily?date=2026-12-19");
    expect(playHrefForDate("2026-12-19", "2026-12-24", true)).toBe("/play/daily?date=2026-12-19&replay=1");
    expect(playHrefForDate("2026-12-24", "2026-12-24", true)).toBe("/play/daily?replay=1");
  });
});
