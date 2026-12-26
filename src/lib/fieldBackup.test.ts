import { beforeEach, describe, expect, it } from "vitest";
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
    const backup = exportFieldBackup(new Date("2026-12-26T00:00:00.000Z"));
    expect(backup.kind).toBe("biotap-field-backup");
    expect(backup.dossier.avatarEmblem).toBe("owl");
    expect(backup.groups).toHaveLength(1);

    resetLocalProgress();
    resetLocalGroupsCache();
    expect(loadLocalGroups()).toHaveLength(0);

    importFieldBackup(backup);
    resetLocalGroupsCache();
    expect(loadLocalGroups()[0]?.name).toBe("Dawn Chorus");
    expect(exportFieldBackup().dossier.bio).toBe("Keeps a dawn notebook");
  });

  it("rejects files that are not BioTap backups", () => {
    expect(() => parseFieldBackup({ kind: "other" })).toThrow(/BioTap field backup/);
    expect(() => parseFieldBackup("not-json")).toThrow();
  });
});
