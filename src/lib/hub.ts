import { buildDailyPuzzle, todayIso, visibleStreak, globalAverageForDate } from "@/domain/daily";
import type { RunResult } from "@/domain/types";

export { buildDailyPuzzle, todayIso, visibleStreak, globalAverageForDate };

export function findRunSafe(runs: RunResult[], date: string, mode: RunResult["mode"]): RunResult | undefined {
  return runs.find((run) => run.date === date && run.mode === mode);
}

export function formatDisplayDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
