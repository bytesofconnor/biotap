import { SPECIES_CATALOG } from "@/data";
import { COUSINS_PAIRS, readCousinsRuns } from "@/domain/cousinsOrTwins";
import { connectionsPuzzleById, speciesIdsForPuzzle } from "@/domain/connections";
import { rangeAreaKm2 } from "@/domain/geo";
import {
  rangeFootprintLabel,
  specimenElevationSpec,
  taxonBadgeLabel,
} from "@/domain/specimenCard";
import type { AtlasEntry, ConservationStatus, RunResult, Species } from "@/domain/types";
import { readConnectionsStore } from "@/lib/connectionsStorage";
import { driverForSpecies } from "@/lib/earthForces/drivers";
import { loadAtlas, loadRuns } from "@/lib/storage";
import { listTransectDailyRuns, readTransectProgress } from "@/lib/transectStorage";
import { TRANSECT_STORAGE_KEY, type TransectRun } from "@/domain/transectKeys";

export const IUCN_PIP_CODES = ["LC", "NT", "VU", "EN", "CR"] as const;
export type IucnPipCode = (typeof IUCN_PIP_CODES)[number];

export type SpecimenRarity = "Apex" | "Rare" | "Uncommon" | "Common";
export type CardStage = 1 | 2 | 3;
export type CardStageLabel = "Silhouette" | "Field Plate" | "Mastered 3D Foil";

export type NaturalistCheckId = "globe" | "taxonomy" | "transect";

export type NaturalistCheck = {
  id: NaturalistCheckId;
  label: string;
  earned: boolean;
};

export type GameHistorySnapshot = {
  atlas: AtlasEntry[];
  runs: RunResult[];
  cousinsSpeciesIds: string[];
  connectionsSpeciesIds: string[];
  transectSpeciesIds: string[];
};

export type SpecimenCardStats = {
  elevation: string;
  rangeFootprint: string;
  rangeKm2: number;
  trophicRole: string;
  iucnCode: IucnPipCode | null;
  iucnLabel: string;
};

export type SpecimenCardModel = {
  species: Species;
  catalogIndex: number;
  catalogTotal: number;
  catalogLabel: string;
  rarity: SpecimenRarity;
  stats: SpecimenCardStats;
  hasModel3d: boolean;
};

const CONSERVATION_TO_PIP: Partial<Record<ConservationStatus, IucnPipCode>> = {
  "Least Concern": "LC",
  "Near Threatened": "NT",
  Vulnerable: "VU",
  Endangered: "EN",
  "Critically Endangered": "CR",
};

const CATALOG_INDEX = new Map(SPECIES_CATALOG.map((species, index) => [species.id, index]));

export function iucnPipForSpecies(species: Species): IucnPipCode | null {
  const code = species.iucnCode;
  if (code === "LC" || code === "NT" || code === "VU" || code === "EN" || code === "CR") return code;
  return CONSERVATION_TO_PIP[species.conservation] ?? null;
}

export function rarityForSpecies(species: Species): SpecimenRarity {
  const pip = iucnPipForSpecies(species);
  const endemic = species.microEndemic;
  if (pip === "CR" || species.conservation === "Extinct in the Wild") return "Apex";
  if (pip === "EN" && endemic) return "Apex";
  if (pip === "EN" || pip === "VU") return "Rare";
  if (pip === "NT") return "Uncommon";
  if (pip === "LC" && endemic) return "Uncommon";
  if (!pip && endemic) return "Uncommon";
  return "Common";
}

export function catalogIndexForSpecies(speciesId: string): number {
  return CATALOG_INDEX.get(speciesId) ?? -1;
}

export function catalogLabelForSpecies(speciesId: string, total = SPECIES_CATALOG.length): string {
  const index = catalogIndexForSpecies(speciesId);
  const number = index >= 0 ? index + 1 : 0;
  return `#${String(number).padStart(3, "0")} / ${total}`;
}

export function formatRangeKm2(km2: number): string {
  if (!Number.isFinite(km2) || km2 <= 0) return "Range unmapped";
  if (km2 < 10_000) return `${Math.round(km2).toLocaleString("en-US")} km²`;
  if (km2 < 1_000_000) return `${Math.round(km2).toLocaleString("en-US")} km²`;
  const millions = km2 / 1_000_000;
  const digits = millions >= 10 ? 0 : 1;
  return `${millions.toFixed(digits)} million km²`;
}

export function rangeFootprintStat(species: Species): { label: string; km2: number } {
  const km2 = rangeAreaKm2(species.range);
  return {
    km2,
    label: `${formatRangeKm2(km2)} · ${rangeFootprintLabel(species)}`,
  };
}

export function trophicRoleForSpecies(species: Species): string {
  const taxon = taxonBadgeLabel(species);
  const driver = driverForSpecies(species).label;
  return `${taxon} · ${driver}`;
}

export function specimenCardStats(species: Species): SpecimenCardStats {
  const range = rangeFootprintStat(species);
  return {
    elevation: specimenElevationSpec(species),
    rangeFootprint: range.label,
    rangeKm2: range.km2,
    trophicRole: trophicRoleForSpecies(species),
    iucnCode: iucnPipForSpecies(species),
    iucnLabel: species.conservation,
  };
}

export function specimenCardModel(species: Species): SpecimenCardModel {
  return {
    species,
    catalogIndex: catalogIndexForSpecies(species.id),
    catalogTotal: SPECIES_CATALOG.length,
    catalogLabel: catalogLabelForSpecies(species.id),
    rarity: rarityForSpecies(species),
    stats: specimenCardStats(species),
    hasModel3d: Boolean(species.media.model3dUrl),
  };
}

export function emptyGameHistory(): GameHistorySnapshot {
  return {
    atlas: [],
    runs: [],
    cousinsSpeciesIds: [],
    connectionsSpeciesIds: [],
    transectSpeciesIds: [],
  };
}

function uniqueIds(ids: Iterable<string>): string[] {
  return [...new Set([...ids].filter(Boolean))];
}

function cousinsSpeciesFromStorage(): string[] {
  if (typeof window === "undefined") return [];
  const pairById = new Map(COUSINS_PAIRS.map((pair) => [pair.id, pair]));
  const ids: string[] = [];
  for (const run of readCousinsRuns(window.localStorage)) {
    for (const pairId of run.pairIds ?? []) {
      const pair = pairById.get(pairId);
      if (!pair) continue;
      ids.push(pair.leftId, pair.rightId);
    }
  }
  return uniqueIds(ids);
}

function connectionsSpeciesFromStorage(): string[] {
  if (typeof window === "undefined") return [];
  const ids: string[] = [];
  const store = readConnectionsStore();
  for (const run of Object.values(store.runs)) {
    const puzzle = connectionsPuzzleById(run.puzzleId);
    if (!puzzle) continue;
    ids.push(...speciesIdsForPuzzle(puzzle));
  }
  return uniqueIds(ids);
}

function transectSpeciesFromStorage(): string[] {
  if (typeof window === "undefined") return [];
  const ids: string[] = [];
  for (const run of listTransectDailyRuns()) {
    ids.push(...(run.speciesIds ?? []));
  }
  try {
    const raw = window.localStorage.getItem(TRANSECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { practice?: TransectRun | null };
      if (parsed.practice?.speciesIds) ids.push(...parsed.practice.speciesIds);
    }
  } catch {
    // Ignore a corrupt transect store; mastery simply stays at the globe axis.
  }
  const progress = readTransectProgress();
  if (progress?.speciesIds) ids.push(...progress.speciesIds);
  return uniqueIds(ids);
}

export function readGameHistoryFromStorage(): GameHistorySnapshot {
  if (typeof window === "undefined") return emptyGameHistory();
  return {
    atlas: loadAtlas(),
    runs: loadRuns(),
    cousinsSpeciesIds: cousinsSpeciesFromStorage(),
    connectionsSpeciesIds: connectionsSpeciesFromStorage(),
    transectSpeciesIds: transectSpeciesFromStorage(),
  };
}

export function naturalistChecksForSpecies(
  speciesId: string,
  history: GameHistorySnapshot,
): NaturalistCheck[] {
  const globe = history.atlas.some((entry) => entry.speciesId === speciesId);
  const taxonomy =
    history.cousinsSpeciesIds.includes(speciesId) || history.connectionsSpeciesIds.includes(speciesId);
  const transect = history.transectSpeciesIds.includes(speciesId);
  return [
    { id: "globe", label: "Globe pin", earned: globe },
    { id: "taxonomy", label: "Relatives or Connections", earned: taxonomy },
    { id: "transect", label: "Vertical Transect", earned: transect },
  ];
}

export function masteryCount(checks: NaturalistCheck[]): number {
  return checks.filter((check) => check.earned).length;
}

export function sightedInGame(speciesId: string, history: GameHistorySnapshot): boolean {
  return naturalistChecksForSpecies(speciesId, history).some((check) => check.earned);
}

export function cardStageForSpecies(speciesId: string, history: GameHistorySnapshot): CardStage {
  const checks = naturalistChecksForSpecies(speciesId, history);
  if (masteryCount(checks) >= 3) return 3;
  if (sightedInGame(speciesId, history)) return 2;
  return 1;
}

export function cardStageLabel(stage: CardStage): CardStageLabel {
  if (stage === 3) return "Mastered 3D Foil";
  if (stage === 2) return "Field Plate";
  return "Silhouette";
}

export type GameMasteryRecord = {
  firstSighted: string | null;
  bestPinPercent: number | null;
  sightings: number;
  checks: NaturalistCheck[];
  earned: number;
  stage: CardStage;
  stageLabel: CardStageLabel;
};

export function gameMasteryForSpecies(speciesId: string, history: GameHistorySnapshot): GameMasteryRecord {
  const atlas = history.atlas.find((entry) => entry.speciesId === speciesId);
  const checks = naturalistChecksForSpecies(speciesId, history);
  const earned = masteryCount(checks);
  const stage = cardStageForSpecies(speciesId, history);
  let firstSighted = atlas?.discoveredAt ?? null;
  let sightings = atlas?.timesSeen ?? 0;
  for (const run of history.runs) {
    for (const guess of run.guesses) {
      if (guess.speciesId !== speciesId) continue;
      sightings = Math.max(sightings, 1);
      if (!firstSighted || run.completedAt < firstSighted) firstSighted = run.completedAt;
    }
  }
  if (!firstSighted && sightedInGame(speciesId, history)) {
    firstSighted = atlas?.discoveredAt ?? null;
  }
  return {
    firstSighted,
    bestPinPercent: atlas ? atlas.bestPercent : null,
    sightings: atlas?.timesSeen ?? (sightedInGame(speciesId, history) ? Math.max(1, sightings) : 0),
    checks,
    earned,
    stage,
    stageLabel: cardStageLabel(stage),
  };
}

export function formatSightedDate(iso: string | null): string {
  if (!iso) return "Not yet sighted in play";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
