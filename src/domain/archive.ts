import { addDays, isIsoDate, priorDates, puzzleNumberForDate, todayIso } from "./daily";
import type { RunResult } from "./types";

/**
 * First playable Daily 5 archive date. Repo history begins 2026-12-22 and Daily
 * numbering starts at BIOTAP_EPOCH 2026-01-01; this constant is the approved
 * archive floor so every calendar day from September 2026 stays reachable.
 */
export const ARCHIVE_START_DATE = "2026-09-01";

export type ArchiveDay = {
  date: string;
  puzzleNumber: number;
  completed: boolean;
  score: number | null;
  caughtUpLater: boolean;
};

export type CalendarDayStatus =
  | "before-start"
  | "future"
  | "today-unplayed"
  | "today-played"
  | "live-played"
  | "caught-up"
  | "unplayed";

export type DailyDateIssue = "invalid" | "before-start" | "future";

export function isDailyHistoryRun(run: RunResult): boolean {
  return (run.mode === "daily" || run.mode === "archive") && run.guesses.length >= 5;
}

export function findDailyHistoryRun(runs: RunResult[], date: string): RunResult | undefined {
  const matches = runs.filter((run) => run.date === date && isDailyHistoryRun(run));
  return matches.find((run) => run.mode === "daily") ?? matches[0];
}

export function isCaughtUpLater(run: RunResult): boolean {
  return run.mode === "archive";
}

export function dailyDateIssue(date: string, today = todayIso()): DailyDateIssue | null {
  if (!isIsoDate(date)) return "invalid";
  if (date < ARCHIVE_START_DATE) return "before-start";
  if (date > today) return "future";
  return null;
}

export function isPlayableDailyDate(date: string, today = todayIso()): boolean {
  return dailyDateIssue(date, today) === null;
}

export function archiveDays(today: string, runs: RunResult[], count = 7): ArchiveDay[] {
  return priorDates(today, count)
    .filter((date) => date >= ARCHIVE_START_DATE)
    .map((date) => {
      const run = findDailyHistoryRun(runs, date);
      const completed = Boolean(run);
      return {
        date,
        puzzleNumber: puzzleNumberForDate(date),
        completed,
        score: completed && run ? run.totalScore : null,
        caughtUpLater: Boolean(run && isCaughtUpLater(run)),
      };
    });
}

export function calendarDayStatus(date: string, today: string, runs: RunResult[]): CalendarDayStatus {
  if (date < ARCHIVE_START_DATE) return "before-start";
  if (date > today) return "future";
  const run = findDailyHistoryRun(runs, date);
  if (date === today) return run ? "today-played" : "today-unplayed";
  if (!run) return "unplayed";
  return isCaughtUpLater(run) ? "caught-up" : "live-played";
}

export function monthKey(date: string): string {
  return date.slice(0, 7);
}

export function addMonths(yearMonth: string, delta: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const parsed = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1 + delta, 1));
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function clampArchiveMonth(yearMonth: string, today: string): string {
  const start = monthKey(ARCHIVE_START_DATE);
  const end = monthKey(today);
  if (yearMonth < start) return start;
  if (yearMonth > end) return end;
  return yearMonth;
}

export type CalendarCell = {
  date: string;
  inMonth: boolean;
};

export function calendarMonthCells(yearMonth: string): CalendarCell[] {
  const [year, month] = yearMonth.split("-").map(Number);
  const first = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 1));
  const startPad = first.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year ?? 2026, month ?? 1, 0)).getUTCDate();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < startPad; i++) {
    const date = addDays(formatUtc(first), i - startPad);
    cells.push({ date, inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      date: `${yearMonth}-${String(day).padStart(2, "0")}`,
      inMonth: true,
    });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1]!.date;
    cells.push({ date: addDays(last, 1), inMonth: false });
  }
  return cells;
}

function formatUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function formatArchiveMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  return new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatArchiveDayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function playHrefForDate(date: string, today: string, practice = false): string {
  if (date === today && !practice) return "/play/daily";
  const params = new URLSearchParams();
  if (date !== today) params.set("date", date);
  if (practice) params.set("replay", "1");
  const query = params.toString();
  return query ? `/play/daily?${query}` : "/play/daily";
}

export function shouldApplyLiveStreak(mode: RunResult["mode"], date: string, today: string, practice: boolean): boolean {
  return mode === "daily" && date === today && !practice;
}

export function shouldPersistFinishedRun(practice: boolean): boolean {
  return !practice;
}
