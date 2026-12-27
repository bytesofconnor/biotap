import { addDays } from "@/domain/daily";
import type { ConnectionsShareGuess } from "@/domain/connections";

export const CONNECTIONS_STORAGE_KEY = "biotap:v1:connections";

export type ConnectionsRun = {
  date: string;
  puzzleId: string;
  selected: string[];
  remaining: string[];
  shuffleNonce: number;
  solvedGroupIds: string[];
  mistakes: number;
  guesses: ConnectionsShareGuess[];
  hintedGroupIds?: string[];
  status: "playing" | "won" | "lost";
  completedAt?: string;
};

export type ConnectionsStreak = {
  current: number;
  best: number;
  lastWonDate: string | null;
};

export type ConnectionsStore = {
  runs: Record<string, ConnectionsRun>;
  streak: ConnectionsStreak;
};

const EMPTY_STREAK: ConnectionsStreak = { current: 0, best: 0, lastWonDate: null };
const EMPTY_STORE: ConnectionsStore = { runs: {}, streak: { ...EMPTY_STREAK } };

let cachedStore: ConnectionsStore | null = null;
const listeners = new Set<() => void>();

export function emptyConnectionsStore(): ConnectionsStore {
  return { runs: {}, streak: { ...EMPTY_STREAK } };
}

export function subscribeConnectionsStore(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = () => {
    cachedStore = null;
    listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function readConnectionsSnapshot(): ConnectionsStore {
  if (!cachedStore) cachedStore = readConnectionsStore();
  return cachedStore;
}

export function readConnectionsServerSnapshot(): ConnectionsStore {
  return EMPTY_STORE;
}

function notifyConnectionsStore() {
  cachedStore = null;
  listeners.forEach((listener) => listener());
}

export function readConnectionsStore(): ConnectionsStore {
  if (typeof window === "undefined") return emptyConnectionsStore();
  try {
    const raw = window.localStorage.getItem(CONNECTIONS_STORAGE_KEY);
    if (!raw) return emptyConnectionsStore();
    const parsed = JSON.parse(raw) as Partial<ConnectionsStore>;
    return {
      runs: parsed.runs && typeof parsed.runs === "object" ? parsed.runs : {},
      streak: {
        current: Number(parsed.streak?.current) || 0,
        best: Number(parsed.streak?.best) || 0,
        lastWonDate: parsed.streak?.lastWonDate ?? null,
      },
    };
  } catch {
    return emptyConnectionsStore();
  }
}

export function writeConnectionsStore(store: ConnectionsStore): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONNECTIONS_STORAGE_KEY, JSON.stringify(store));
  notifyConnectionsStore();
}

export function nextConnectionsStreak(streak: ConnectionsStreak, date: string, won: boolean): ConnectionsStreak {
  if (!won) {
    if (streak.lastWonDate === date) return streak;
    const yesterday = addDays(date, -1);
    if (streak.lastWonDate && streak.lastWonDate < yesterday) {
      return { ...streak, current: 0 };
    }
    return streak;
  }
  if (streak.lastWonDate === date) return streak;
  const yesterday = addDays(date, -1);
  const current = streak.lastWonDate === yesterday ? streak.current + 1 : 1;
  return {
    current,
    best: Math.max(streak.best, current),
    lastWonDate: date,
  };
}

export function saveConnectionsRun(run: ConnectionsRun, today: string): ConnectionsStore {
  const store = readConnectionsStore();
  store.runs[run.date] = run;
  if (run.date === today && (run.status === "won" || run.status === "lost")) {
    store.streak = nextConnectionsStreak(store.streak, run.date, run.status === "won");
  }
  writeConnectionsStore(store);
  return store;
}
