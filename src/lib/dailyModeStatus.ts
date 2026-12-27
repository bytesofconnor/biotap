import { findCousinsDailyRun, readCousinsRuns } from "@/domain/cousinsOrTwins";
import { todayIso } from "@/domain/daily";
import { readConnectionsStore } from "@/lib/connectionsStorage";
import { readTransectRun } from "@/lib/transectStorage";

export type DailyModeStatus = {
  connections: "idle" | "playing" | "done";
  cousins: "idle" | "playing" | "done";
  transect: "idle" | "playing" | "done";
};

export function readDailyModeStatus(today = todayIso()): DailyModeStatus {
  if (typeof window === "undefined") {
    return { connections: "idle", cousins: "idle", transect: "idle" };
  }
  const connectionsRun = readConnectionsStore().runs[today];
  const cousinsDone = Boolean(findCousinsDailyRun(readCousinsRuns(window.localStorage), today));
  const cousinsProgress = readCousinsProgressDate() === today;
  const transectDone = Boolean(readTransectRun(today, "daily"));
  const transectProgress = readTransectProgressDate() === today;
  return {
    connections: connectionsRun
      ? connectionsRun.status === "playing"
        ? "playing"
        : "done"
      : "idle",
    cousins: cousinsDone ? "done" : cousinsProgress ? "playing" : "idle",
    transect: transectDone ? "done" : transectProgress ? "playing" : "idle",
  };
}

function readCousinsProgressDate(): string | null {
  try {
    const raw = window.localStorage.getItem("biotap:v1:cousinsProgress");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { date?: string };
    return typeof parsed.date === "string" ? parsed.date : null;
  } catch {
    return null;
  }
}

function readTransectProgressDate(): string | null {
  try {
    const raw = window.localStorage.getItem("biotap:v1:transectProgress");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { date?: string; guesses?: unknown[] };
    if (typeof parsed.date !== "string") return null;
    if (!Array.isArray(parsed.guesses) || parsed.guesses.length === 0) return parsed.date;
    return parsed.date;
  } catch {
    return null;
  }
}

export function dailyModeCta(status: DailyModeStatus[keyof DailyModeStatus], idle: string, playing: string, done: string): string {
  if (status === "done") return done;
  if (status === "playing") return playing;
  return idle;
}
