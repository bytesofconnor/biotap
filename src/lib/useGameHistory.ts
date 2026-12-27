"use client";

import { useMemo, useSyncExternalStore } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { emptyGameHistory, readGameHistoryFromStorage, type GameHistorySnapshot } from "@/lib/specimenCards";

function subscribeHistory(listener: () => void): () => void {
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("storage", listener);
  };
}

function readHistoryKey(): string {
  if (typeof window === "undefined") return "";
  return [
    window.localStorage.getItem("biotap:v1:atlas") ?? "",
    window.localStorage.getItem("biotap:v1:runs") ?? "",
    window.localStorage.getItem("biotap:v1:cousinsRuns") ?? "",
    window.localStorage.getItem("biotap:v1:connections") ?? "",
    window.localStorage.getItem("biotap:v1:transect") ?? "",
  ].join("|");
}

export function useGameHistory(): GameHistorySnapshot {
  const { atlas, runs } = usePlayerStore();
  const key = useSyncExternalStore(subscribeHistory, readHistoryKey, () => "");
  return useMemo(() => {
    if (typeof window === "undefined") return emptyGameHistory();
    const history = readGameHistoryFromStorage();
    return { ...history, atlas, runs };
    // key forces a refresh when cousin/connections/transect stores change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atlas, runs, key]);
}
