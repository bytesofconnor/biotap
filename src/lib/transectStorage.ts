import {
  TRANSECT_STORAGE_KEY,
  type TransectMode,
  type TransectRun,
} from "@/domain/transect";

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
}

export function clearPracticeTransect() {
  const store = readStore();
  store.practice = null;
  writeStore(store);
}

export function listTransectDailyRuns(): TransectRun[] {
  return Object.values(readStore().daily).sort((a, b) => b.date.localeCompare(a.date));
}
