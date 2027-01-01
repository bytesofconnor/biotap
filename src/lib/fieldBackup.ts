import type { AtlasEntry, PlayerStats, RunResult } from "@/domain/types";
import { sanitizeFieldDossier, type FieldDossier } from "@/domain/fieldDossier";
import { loadFieldDossier, saveFieldDossier } from "@/lib/fieldDossier";
import { loadLocalGroups, replaceLocalGroups, type LocalGroup } from "@/lib/localGroups";
import { COUSINS_STORAGE_KEY } from "@/domain/cousinsOrTwins";
import { TRANSECT_STORAGE_KEY } from "@/domain/transectKeys";
import { CONNECTIONS_STORAGE_KEY } from "@/lib/connectionsStorage";
import { PATH_PROGRESS_KEY } from "@/lib/paths/pathProgress";
import {
  loadAtlas,
  loadRuns,
  loadSettings,
  loadStats,
  saveAtlas,
  saveRuns,
  saveSettings,
  saveStats,
  type PlayerSettings,
} from "@/lib/storage";

export const BACKUP_VERSION = 1;
export const BACKUP_KIND = "biotap-field-backup";

export type FieldBackup = {
  kind: typeof BACKUP_KIND;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  dossier: FieldDossier;
  runs: RunResult[];
  atlas: AtlasEntry[];
  stats: PlayerStats;
  settings: PlayerSettings;
  groups: LocalGroup[];
  pathProgress: unknown;
  cousinsRuns: unknown;
  transectRuns: unknown;
  connectionsStore: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readStoredJson(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

export function exportFieldBackup(now = new Date()): FieldBackup {
  return {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    dossier: loadFieldDossier(),
    runs: loadRuns(),
    atlas: loadAtlas(),
    stats: loadStats(),
    settings: loadSettings(),
    groups: loadLocalGroups(),
    pathProgress: readStoredJson(PATH_PROGRESS_KEY),
    cousinsRuns: readStoredJson(COUSINS_STORAGE_KEY),
    transectRuns: readStoredJson(TRANSECT_STORAGE_KEY),
    connectionsStore: readStoredJson(CONNECTIONS_STORAGE_KEY),
  };
}

export function parseFieldBackup(raw: unknown): FieldBackup {
  const value = typeof raw === "string" ? (JSON.parse(raw) as unknown) : raw;
  if (!isRecord(value)) throw new Error("That file is not a Wallacea field backup.");
  if (value.kind !== BACKUP_KIND) throw new Error("That file is not a Wallacea field backup.");
  if (value.version !== BACKUP_VERSION) throw new Error("This backup version is not supported.");
  if (!Array.isArray(value.runs) || !Array.isArray(value.atlas) || !Array.isArray(value.groups)) {
    throw new Error("This backup is missing scores, atlas finds, or groups.");
  }
  if (!isRecord(value.stats) || !isRecord(value.dossier)) {
    throw new Error("This backup is missing the Field Dossier or streak totals.");
  }
  return {
    kind: BACKUP_KIND,
    version: BACKUP_VERSION,
    exportedAt: typeof value.exportedAt === "string" ? value.exportedAt : new Date().toISOString(),
    dossier: sanitizeFieldDossier(value.dossier as Partial<FieldDossier>),
    runs: value.runs as RunResult[],
    atlas: value.atlas as AtlasEntry[],
    stats: value.stats as PlayerStats,
    settings: (isRecord(value.settings) ? value.settings : loadSettings()) as PlayerSettings,
    groups: value.groups as LocalGroup[],
    pathProgress: value.pathProgress ?? null,
    cousinsRuns: value.cousinsRuns ?? null,
    transectRuns: value.transectRuns ?? null,
    connectionsStore: value.connectionsStore ?? null,
  };
}

export function importFieldBackup(raw: unknown): FieldBackup {
  const backup = parseFieldBackup(raw);
  saveFieldDossier(backup.dossier);
  saveRuns(backup.runs);
  saveAtlas(backup.atlas);
  saveStats(backup.stats);
  saveSettings(backup.settings);
  replaceLocalGroups(backup.groups);
  if (typeof window !== "undefined") {
    if (backup.pathProgress == null) window.localStorage.removeItem(PATH_PROGRESS_KEY);
    else window.localStorage.setItem(PATH_PROGRESS_KEY, JSON.stringify(backup.pathProgress));
    if (backup.cousinsRuns == null) window.localStorage.removeItem(COUSINS_STORAGE_KEY);
    else window.localStorage.setItem(COUSINS_STORAGE_KEY, JSON.stringify(backup.cousinsRuns));
    if (backup.transectRuns == null) window.localStorage.removeItem(TRANSECT_STORAGE_KEY);
    else window.localStorage.setItem(TRANSECT_STORAGE_KEY, JSON.stringify(backup.transectRuns));
    if (backup.connectionsStore == null) window.localStorage.removeItem(CONNECTIONS_STORAGE_KEY);
    else window.localStorage.setItem(CONNECTIONS_STORAGE_KEY, JSON.stringify(backup.connectionsStore));
    window.dispatchEvent(new Event("biotap-storage"));
  }
  return backup;
}

export function downloadFieldBackup(): void {
  const backup = exportFieldBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `wallacea-field-backup-${backup.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function resetLocalProgress(): void {
  if (typeof window === "undefined") return;
  const keep = new Set(["biotap:v1:player", "biotap:v1:settings", "biotap:v1:googlePromptDismissed"]);
  const keys: string[] = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key?.startsWith("biotap:") && !keep.has(key)) keys.push(key);
  }
  for (const key of keys) window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("biotap-storage"));
}
