import { priorDates, puzzleNumberForDate } from "./daily";
import type { RunResult } from "./types";

export type ArchiveDay = {
  date: string;
  puzzleNumber: number;
  completed: boolean;
  score: number | null;
};

export function archiveDays(today: string, runs: RunResult[], count = 7): ArchiveDay[] {
  return priorDates(today, count).map((date) => {
    const run = runs.find((entry) => entry.date === date && entry.mode === "daily");
    const completed = Boolean(run && run.guesses.length >= 5);
    return {
      date,
      puzzleNumber: puzzleNumberForDate(date),
      completed,
      score: completed && run ? run.totalScore : null,
    };
  });
}
