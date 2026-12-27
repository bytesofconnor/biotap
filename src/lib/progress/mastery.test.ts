import { describe, expect, it } from "vitest";
import { SPECIES_CATALOG } from "@/data";
import type { AtlasEntry } from "@/domain/types";
import { WWF_REALMS } from "@/domain/types";
import {
  aggregateRealmMastery,
  blindSpotRealm,
  buildFieldLog,
  tierForDay,
} from "./mastery";

function entry(speciesId: string, bestPercent: number): AtlasEntry {
  return {
    speciesId,
    discoveredAt: "2026-12-22T00:00:00.000Z",
    bestPercent,
    bestPoints: bestPercent,
    timesSeen: 1,
    lastMode: "daily",
  };
}

describe("mastery dashboard", () => {
  it("T20-1 returns eight atlas-ordered rows with live corpus totals", () => {
    const rows = aggregateRealmMastery(SPECIES_CATALOG, []);
    expect(rows.map((row) => row.realm)).toEqual([...WWF_REALMS]);
    for (const row of rows) {
      expect(row.total).toBe(SPECIES_CATALOG.filter((species) => species.realm === row.realm).length);
    }
  });

  it("T20-2 counts unique discovered species per realm", () => {
    const polar = SPECIES_CATALOG.find((species) => species.id === "polar-bear")!;
    const rows = aggregateRealmMastery(SPECIES_CATALOG, [entry(polar.id, 80), entry(polar.id, 90)]);
    const palearctic = rows.find((row) => row.realm === "Palearctic")!;
    expect(palearctic.discovered).toBe(1);
  });

  it("T20-3 averages each species best accuracy and stays null when empty", () => {
    const members = SPECIES_CATALOG.filter((species) => species.realm === "Nearctic").slice(0, 2);
    const rows = aggregateRealmMastery(SPECIES_CATALOG, [
      entry(members[0]!.id, 40),
      entry(members[1]!.id, 80),
    ]);
    expect(rows.find((row) => row.realm === "Nearctic")?.avgAccuracy).toBe(60);
    expect(rows.find((row) => row.realm === "Oceanic")?.avgAccuracy).toBeNull();
  });

  it("T20-4 picks the lowest discovered average as the blind spot", () => {
    const nearctic = SPECIES_CATALOG.find((species) => species.realm === "Nearctic")!;
    const oceanic = SPECIES_CATALOG.find((species) => species.realm === "Oceanic")!;
    const rows = aggregateRealmMastery(SPECIES_CATALOG, [entry(nearctic.id, 30), entry(oceanic.id, 90)]);
    expect(blindSpotRealm(rows)?.realm).toBe("Nearctic");
    expect(blindSpotRealm(aggregateRealmMastery(SPECIES_CATALOG, []))).toBeNull();
  });

  it("T20-5 maps realms to practice packs", () => {
    const rows = aggregateRealmMastery(SPECIES_CATALOG, []);
    expect(rows.find((row) => row.realm === "Afrotropical")?.practiceHref).toBe("/play/daily?pack=desert-rain-shadow");
    expect(rows.find((row) => row.realm === "Oceanic")?.practicePack).toBe("island-endemics");
  });

  it("T20-6 builds a 30-day log ending today across month boundaries", () => {
    const log = buildFieldLog("2026-01-05", 30, [{ dateISO: "2026-01-05", score: 640, completed: true }]);
    expect(log).toHaveLength(30);
    expect(log[0]?.dateISO).toBe("2025-12-07");
    expect(log[29]?.dateISO).toBe("2026-01-05");
    expect(log[29]?.isToday).toBe(true);
  });

  it("T20-7 maps daily scores onto heatmap tiers", () => {
    expect(tierForDay(undefined, false)).toBe("missed");
    expect(tierForDay({ dateISO: "2026-12-01", score: 499, completed: true }, false)).toBe("low");
    expect(tierForDay({ dateISO: "2026-12-01", score: 500, completed: true }, false)).toBe("mid");
    expect(tierForDay({ dateISO: "2026-12-01", score: 700, completed: true }, false)).toBe("high");
    expect(tierForDay({ dateISO: "2026-12-01", score: 849, completed: true }, false)).toBe("high");
    expect(tierForDay({ dateISO: "2026-12-01", score: 850, completed: true }, false)).toBe("gold");
    expect(tierForDay({ dateISO: "2026-12-01", score: 1000, completed: true }, false)).toBe("gold");
  });
});
