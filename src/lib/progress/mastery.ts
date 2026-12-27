import { packIsPlayable } from "@/lib/packs/selectPackRounds";
import { PRACTICE_PACKS, type PackSlug } from "@/content/practicePacks";
import type { AtlasEntry, BiogeographicRealm, Species } from "@/domain/types";
import { WWF_REALMS } from "@/domain/types";

export type RealmPractice = PackSlug | "endless";

export const REALM_PRACTICE: Record<BiogeographicRealm, PackSlug> = {
  Palearctic: "alpine-polar",
  Nearctic: "alpine-polar",
  Neotropical: "rainforest-canopy",
  Afrotropical: "desert-rain-shadow",
  Indomalayan: "wallacea-australasia",
  Australasian: "wallacea-australasia",
  Antarctic: "alpine-polar",
  Oceanic: "island-endemics",
};

export type RealmMasteryRow = {
  realm: BiogeographicRealm;
  label: string;
  discovered: number;
  total: number;
  avgAccuracy: number | null;
  practicePack: RealmPractice;
  practiceHref: string;
};

export function aggregateRealmMastery(corpus: Species[], atlas: AtlasEntry[]): RealmMasteryRow[] {
  const byId = new Map(atlas.map((entry) => [entry.speciesId, entry]));
  return WWF_REALMS.map((realm) => {
    const members = corpus.filter((species) => species.realm === realm);
    const discoveredMembers = members.filter((species) => byId.has(species.id));
    const avgAccuracy =
      discoveredMembers.length === 0
        ? null
        : Math.round(
            discoveredMembers.reduce((sum, species) => sum + (byId.get(species.id)?.bestPercent ?? 0), 0) /
              discoveredMembers.length,
          );
    const mapped = REALM_PRACTICE[realm];
    const pack = PRACTICE_PACKS.find((item) => item.slug === mapped);
    const playable = pack ? packIsPlayable(pack, corpus) : false;
    return {
      realm,
      label: realm,
      discovered: discoveredMembers.length,
      total: members.length,
      avgAccuracy,
      practicePack: playable ? mapped : "endless",
      practiceHref: playable ? `/play/daily?pack=${mapped}` : "/play/daily?mode=endless",
    };
  });
}

export function blindSpotRealm(rows: RealmMasteryRow[]): RealmMasteryRow | null {
  const scored = rows.filter((row) => row.discovered > 0 && row.avgAccuracy !== null);
  if (scored.length === 0) return null;
  return scored.reduce((worst, row) => {
    if ((row.avgAccuracy ?? 101) < (worst.avgAccuracy ?? 101)) return row;
    if (row.avgAccuracy === worst.avgAccuracy) {
      const rowRatio = row.total === 0 ? 1 : row.discovered / row.total;
      const worstRatio = worst.total === 0 ? 1 : worst.discovered / worst.total;
      return rowRatio < worstRatio ? row : worst;
    }
    return worst;
  });
}

export type LogTier = "future" | "missed" | "low" | "mid" | "high" | "gold";

export type DailyLogEntry = {
  dateISO: string;
  score: number;
  completed: boolean;
};

export function tierForDay(entry: DailyLogEntry | undefined, isFuture: boolean): LogTier {
  if (isFuture) return "future";
  if (!entry || !entry.completed) return "missed";
  if (entry.score >= 850) return "gold";
  if (entry.score >= 700) return "high";
  if (entry.score >= 500) return "mid";
  return "low";
}

function addDays(dateISO: string, days: number): string {
  const [year, month, day] = dateISO.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, day ?? 1));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function buildFieldLog(
  todayISO: string,
  days: 30,
  log: DailyLogEntry[],
): Array<{ dateISO: string; tier: LogTier; score?: number; isToday: boolean }> {
  const byDate = new Map(log.map((entry) => [entry.dateISO, entry]));
  return Array.from({ length: days }, (_, index) => {
    const dateISO = addDays(todayISO, index - (days - 1));
    const entry = byDate.get(dateISO);
    return {
      dateISO,
      tier: tierForDay(entry, dateISO > todayISO),
      score: entry?.score,
      isToday: dateISO === todayISO,
    };
  });
}
