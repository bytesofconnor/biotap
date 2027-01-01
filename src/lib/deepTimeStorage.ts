import { addDays } from "@/domain/daily";
import type { DeepTimeGuess, DeepTimePack, DeepTimeRun } from "@/domain/deepTime";

export const DEEP_TIME_STORAGE_KEY = "biotap:v1:deepTime";
export const DEEP_TIME_PROGRESS_KEY = "biotap:v1:deepTimeProgress";
export const DEEP_TIME_SHELF_KEY = "biotap:v1:fossilShelf";

export type DeepTimeProgress = {
  date: string;
  mode: "daily" | "practice" | "archive";
  pack?: DeepTimePack;
  roundIndex: number;
  guesses: DeepTimeGuess[];
  speciesIds: string[];
};

type Store = {
  daily: Record<string, DeepTimeRun>;
  practiceBest: Partial<Record<DeepTimePack, number>>;
};

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function emptyStore(): Store {
  return { daily: {}, practiceBest: {} };
}

function readStore(): Store {
  if (!canUseDom()) return emptyStore();
  try {
    const raw = window.localStorage.getItem(DEEP_TIME_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Store;
    return {
      daily: parsed.daily ?? {},
      practiceBest: parsed.practiceBest ?? {},
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: Store) {
  if (!canUseDom()) return;
  window.localStorage.setItem(DEEP_TIME_STORAGE_KEY, JSON.stringify(store));
  window.dispatchEvent(new Event("biotap-storage"));
}

export function readDeepTimeRun(date: string): DeepTimeRun | null {
  return readStore().daily[date] ?? null;
}

export function writeDeepTimeRun(run: DeepTimeRun) {
  const store = readStore();
  if (run.mode !== "practice") store.daily[run.date] = run;
  writeStore(store);
}

export function listDeepTimeRuns(): DeepTimeRun[] {
  return Object.values(readStore().daily).sort((a, b) => a.date.localeCompare(b.date));
}

export function readPracticeBest(pack: DeepTimePack): number | null {
  const value = readStore().practiceBest[pack];
  return typeof value === "number" ? value : null;
}

export function writePracticeBest(pack: DeepTimePack, score: number) {
  const store = readStore();
  const prev = store.practiceBest[pack] ?? 0;
  if (score > prev) store.practiceBest[pack] = score;
  writeStore(store);
}

export function readDeepTimeProgress(): DeepTimeProgress | null {
  if (!canUseDom()) return null;
  try {
    const raw = window.localStorage.getItem(DEEP_TIME_PROGRESS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DeepTimeProgress;
  } catch {
    return null;
  }
}

export function writeDeepTimeProgress(progress: DeepTimeProgress) {
  if (!canUseDom()) return;
  window.localStorage.setItem(DEEP_TIME_PROGRESS_KEY, JSON.stringify(progress));
  window.dispatchEvent(new Event("biotap-storage"));
}

export function clearDeepTimeProgress() {
  if (!canUseDom()) return;
  window.localStorage.removeItem(DEEP_TIME_PROGRESS_KEY);
  window.dispatchEvent(new Event("biotap-storage"));
}

export function readFossilShelf(): string[] {
  if (!canUseDom()) return [];
  try {
    const raw = window.localStorage.getItem(DEEP_TIME_SHELF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function addFossilShelf(ids: string[]): string[] {
  const next = [...new Set([...readFossilShelf(), ...ids])];
  if (canUseDom()) {
    window.localStorage.setItem(DEEP_TIME_SHELF_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("biotap-storage"));
  }
  return next;
}

export function deepTimeStreak(today: string): number {
  const dates = new Set(listDeepTimeRuns().filter((run) => run.mode !== "practice").map((run) => run.date));
  let streak = 0;
  let cursor = dates.has(today) ? today : addDays(today, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
