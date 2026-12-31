import { beforeEach, describe, expect, it } from "vitest";
import { COUSINS_STORAGE_KEY } from "@/domain/cousinsOrTwins";
import { TRANSECT_STORAGE_KEY } from "@/domain/transect";
import { CONNECTIONS_STORAGE_KEY } from "@/lib/connectionsStorage";
import { exportFieldBackup, importFieldBackup, parseFieldBackup, resetLocalProgress } from "@/lib/fieldBackup";
import { saveFieldDossier } from "@/lib/fieldDossier";
import { createLocalGroup, loadLocalGroups, resetLocalGroupsCache } from "@/lib/localGroups";
import { saveDisplayName, saveStats } from "@/lib/storage";

describe("field backup", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLocalGroupsCache();
  });

  it("exports and restores dossier, scores, and groups", () => {
    saveDisplayName("Canopy Reader");
    saveFieldDossier({
      displayName: "Canopy Reader",
      bio: "Keeps a dawn notebook",
      homeRealm: "Nearctic",
      favoriteTaxon: "Birds",
      avatarEmblem: "owl",
      avatarColor: "moss",
    });
    saveStats({
      streak: { current: 4, best: 6, lastCompletedDate: "2026-12-22" },
      totalRuns: 4,
      totalPerfects: 1,
      bestDailyScore: 880,
      birdsRuns: 0,
    });
    createLocalGroup("Dawn Chorus");
    window.localStorage.setItem(COUSINS_STORAGE_KEY, JSON.stringify([{ date: "2026-12-26" }]));
    window.localStorage.setItem(TRANSECT_STORAGE_KEY, JSON.stringify([{ date: "2026-12-26" }]));
    window.localStorage.setItem(CONNECTIONS_STORAGE_KEY, JSON.stringify({ runs: {}, streak: { current: 1, best: 1, lastWonDate: "2026-12-26" } }));
    const backup = exportFieldBackup(new Date("2026-12-26T00:00:00.000Z"));
    expect(backup.kind).toBe("biotap-field-backup");
    expect(backup.dossier.avatarEmblem).toBe("owl");
    expect(backup.groups).toHaveLength(1);
    expect(backup.cousinsRuns).toEqual([{ date: "2026-12-26" }]);
    expect(backup.transectRuns).toEqual([{ date: "2026-12-26" }]);
    expect(backup.connectionsStore).toEqual({
      runs: {},
      streak: { current: 1, best: 1, lastWonDate: "2026-12-26" },
    });

    resetLocalProgress();
    resetLocalGroupsCache();
    expect(loadLocalGroups()).toHaveLength(0);

    importFieldBackup(backup);
    resetLocalGroupsCache();
    expect(loadLocalGroups()[0]?.name).toBe("Dawn Chorus");
    expect(exportFieldBackup().dossier.bio).toBe("Keeps a dawn notebook");
    expect(JSON.parse(window.localStorage.getItem(COUSINS_STORAGE_KEY) ?? "null")).toEqual([
      { date: "2026-12-26" },
    ]);
    expect(JSON.parse(window.localStorage.getItem(TRANSECT_STORAGE_KEY) ?? "null")).toEqual([
      { date: "2026-12-26" },
    ]);
    expect(JSON.parse(window.localStorage.getItem(CONNECTIONS_STORAGE_KEY) ?? "null")).toEqual({
      runs: {},
      streak: { current: 1, best: 1, lastWonDate: "2026-12-26" },
    });
  });

  it("rejects files that are not Wallacea backups", () => {
    expect(() => parseFieldBackup({ kind: "other" })).toThrow(/Wallacea field backup/);
    expect(() => parseFieldBackup("not-json")).toThrow();
  });
});
