import {
  TRANSECT_STORAGE_KEY,
  type TransectGuess,
  type TransectMode,
  type TransectRun,
} from "@/domain/transectKeys";

export const TRANSECT_PROGRESS_KEY = "biotap:v1:transectProgress";

export type TransectProgress = {
  date: string;
  mode: TransectMode;
  speciesIds: string[];
  guesses: TransectGuess[];
  roundIndex: number;
  meters: number;
  locked: boolean;
};

type TransectStore = {
  daily: Record<string, TransectRun>;
  practice: TransectRun | null;
};

function emptyStore(): TransectStore {
  return { daily: {}, practice: null };
}

function readStore(): TransectStore {
  if (typeof window === "undefined") return emptyStore();
  try {
    const raw = window.localStorage.getItem(TRANSECT_STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as TransectStore;
    return {
      daily: parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {},
      practice: parsed.practice ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: TransectStore) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRANSECT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Private mode and quota errors should not crash a finished transect.
  }
}

export function readTransectRun(date: string, mode: TransectMode): TransectRun | null {
  const store = readStore();
  if (mode === "practice") return store.practice;
  return store.daily[date] ?? null;
}

export function writeTransectRun(run: TransectRun) {
  const store = readStore();
  if (run.mode === "practice") {
    store.practice = run;
  } else if (!store.daily[run.date]) {
    store.daily[run.date] = run;
  }
  writeStore(store);
  clearTransectProgress();
}

export function clearPracticeTransect() {
  const store = readStore();
  store.practice = null;
  writeStore(store);
  const progress = readTransectProgress();
  if (progress?.mode === "practice") clearTransectProgress();
}

export function listTransectDailyRuns(): TransectRun[] {
  return Object.values(readStore().daily).sort((a, b) => b.date.localeCompare(a.date));
}

export function readTransectProgress(): TransectProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TRANSECT_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TransectProgress;
    if (!parsed || typeof parsed.date !== "string" || !Array.isArray(parsed.guesses) || !Array.isArray(parsed.speciesIds)) {
      return null;
    }
    return {
      date: parsed.date,
      mode: parsed.mode === "practice" ? "practice" : "daily",
      speciesIds: parsed.speciesIds,
      guesses: parsed.guesses,
      roundIndex: Math.max(0, Number(parsed.roundIndex) || 0),
      meters: Number(parsed.meters) || 0,
      locked: Boolean(parsed.locked),
    };
  } catch {
    return null;
  }
}

export function writeTransectProgress(progress: TransectProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRANSECT_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Quota errors must not crash an in-progress transect.
  }
}

export function clearTransectProgress(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TRANSECT_PROGRESS_KEY);
  } catch {
    // Ignore storage failures while leaving a finished transect.
  }
}
