"use client";

import { useSyncExternalStore } from "react";
import type { AtlasEntry, PlayerStats, RunResult } from "@/domain/types";
import { loadFieldDossier } from "./fieldDossier";
import type { FieldDossier } from "@/domain/fieldDossier";
import {
  DEFAULT_DISPLAY_NAME,
  loadAtlas,
  loadDisplayName,
  loadRuns,
  loadSettings,
  loadStats,
  type PlayerSettings,
} from "./storage";

type Snapshot = {
  runs: RunResult[];
  atlas: AtlasEntry[];
  stats: PlayerStats;
  settings: PlayerSettings;
  displayName: string;
  dossier: FieldDossier;
};

const SERVER_SNAPSHOT: Snapshot = {
  runs: [],
  atlas: [],
  stats: {
    streak: { current: 0, best: 0, lastCompletedDate: null },
    totalRuns: 0,
    totalPerfects: 0,
    bestDailyScore: 0,
    birdsRuns: 0,
  },
  settings: {
    muted: false,
    tapToConfirm: null,
    holdToPlace: false,
    dragGuardMs: 500,
    pinchGuardMs: 500,
    inertiaSensitivity: 0.7,
    startOnTodaysGlobe: false,
    specimens3d: true,
  },
  displayName: DEFAULT_DISPLAY_NAME,
  dossier: {
    displayName: DEFAULT_DISPLAY_NAME,
    bio: "",
    homeRealm: "",
    favoriteTaxon: "",
    avatarEmblem: "compass",
    avatarColor: "brass",
    avatarMode: "species",
    signatureSpeciesId: "snow-leopard",
  },
};

let cached: Snapshot | null = null;
const listeners = new Set<() => void>();

function readSnapshot(): Snapshot {
  if (!cached) {
    cached = {
      runs: loadRuns(),
      atlas: loadAtlas(),
      stats: loadStats(),
      settings: loadSettings(),
      displayName: loadDisplayName(),
      dossier: loadFieldDossier(),
    };
  }
  return cached;
}

export function notifyPlayerStore(): void {
  cached = null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = () => {
    cached = null;
    listener();
  };
  window.addEventListener("biotap-storage", onStorage);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("biotap-storage", onStorage);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePlayerStore(): Snapshot {
  return useSyncExternalStore(subscribe, readSnapshot, () => SERVER_SNAPSHOT);
}
