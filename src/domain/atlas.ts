import type {
  AtlasEntry,
  BiogeographicRealm,
  GameMode,
  NaturalistRank,
  RealmMastery,
  RoundGuess,
  Species,
  TaxonGroup,
} from "./types";
import { WWF_REALMS } from "./types";

export const NATURALIST_RANKS: NaturalistRank[] = [
  { id: "trail-scribe", title: "Trail Scribe", minDiscoveries: 0, minMastery: 0 },
  { id: "ridge-walker", title: "Ridge Walker", minDiscoveries: 5, minMastery: 8 },
  { id: "canopy-reader", title: "Canopy Reader", minDiscoveries: 12, minMastery: 18 },
  { id: "range-mapper", title: "Range Mapper", minDiscoveries: 22, minMastery: 32 },
  { id: "realm-naturalist", title: "Realm Naturalist", minDiscoveries: 34, minMastery: 50 },
  { id: "field-naturalist", title: "Field Naturalist", minDiscoveries: 45, minMastery: 72 },
];

export function emptyAtlas(): AtlasEntry[] {
  return [];
}

export function discoverSpecies(
  atlas: AtlasEntry[],
  guess: RoundGuess,
  mode: GameMode,
  discoveredAt: string,
): AtlasEntry[] {
  const existing = atlas.find((entry) => entry.speciesId === guess.speciesId);
  if (!existing) {
    return [
      ...atlas,
      {
        speciesId: guess.speciesId,
        discoveredAt,
        bestPercent: guess.percent,
        bestPoints: guess.points,
        timesSeen: 1,
        lastMode: mode,
      },
    ];
  }

  return atlas.map((entry) =>
    entry.speciesId === guess.speciesId
      ? {
          ...entry,
          bestPercent: Math.max(entry.bestPercent, guess.percent),
          bestPoints: Math.max(entry.bestPoints, guess.points),
          timesSeen: entry.timesSeen + 1,
          lastMode: mode,
        }
      : entry,
  );
}

export function atlasById(atlas: AtlasEntry[]): Map<string, AtlasEntry> {
  return new Map(atlas.map((entry) => [entry.speciesId, entry]));
}

export function discoveredSpecies(catalog: Species[], atlas: AtlasEntry[]): Species[] {
  const ids = new Set(atlas.map((entry) => entry.speciesId));
  return catalog.filter((species) => ids.has(species.id));
}

export function filterCatalog(
  catalog: Species[],
  realm: BiogeographicRealm | "All",
  taxon: TaxonGroup | "All",
): Species[] {
  return catalog.filter((species) => {
    const realmOk = realm === "All" || species.realm === realm;
    const taxonOk = taxon === "All" || species.taxon === taxon;
    return realmOk && taxonOk;
  });
}

export function realmMastery(catalog: Species[], atlas: AtlasEntry[]): RealmMastery[] {
  const discovered = new Set(atlas.map((entry) => entry.speciesId));
  return WWF_REALMS.map((realm) => {
    const members = catalog.filter((species) => species.realm === realm);
    const found = members.filter((species) => discovered.has(species.id)).length;
    const total = members.length;
    return {
      realm,
      discovered: found,
      total,
      percent: total === 0 ? 0 : Math.round((found / total) * 100),
    };
  });
}

export function overallMasteryPercent(catalog: Species[], atlas: AtlasEntry[]): number {
  if (catalog.length === 0) return 0;
  const discovered = new Set(atlas.map((entry) => entry.speciesId));
  const found = catalog.filter((species) => discovered.has(species.id)).length;
  return Math.round((found / catalog.length) * 100);
}

export function rankForProgress(discoveries: number, masteryPercent: number): NaturalistRank {
  let current = NATURALIST_RANKS[0] as NaturalistRank;
  for (const rank of NATURALIST_RANKS) {
    if (discoveries >= rank.minDiscoveries && masteryPercent >= rank.minMastery) {
      current = rank;
    }
  }
  return current;
}

export function nextRank(current: NaturalistRank): NaturalistRank | null {
  const index = NATURALIST_RANKS.findIndex((rank) => rank.id === current.id);
  return NATURALIST_RANKS[index + 1] ?? null;
}

export function rankProgress(
  discoveries: number,
  masteryPercent: number,
): { current: NaturalistRank; next: NaturalistRank | null; percent: number } {
  const current = rankForProgress(discoveries, masteryPercent);
  const upcoming = nextRank(current);
  if (!upcoming) {
    return { current, next: null, percent: 100 };
  }
  const discoverySpan = Math.max(1, upcoming.minDiscoveries - current.minDiscoveries);
  const masterySpan = Math.max(1, upcoming.minMastery - current.minMastery);
  const discoveryPct = Math.min(1, (discoveries - current.minDiscoveries) / discoverySpan);
  const masteryPct = Math.min(1, (masteryPercent - current.minMastery) / masterySpan);
  return {
    current,
    next: upcoming,
    percent: Math.round(((discoveryPct + masteryPct) / 2) * 100),
  };
}
