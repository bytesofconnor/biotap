import type { ScoreRankId } from "@/domain/ranks";
import type { DriverId } from "@/lib/earthForces/drivers";
import type { EarthForceDriverId, NaturalistRankId } from "./BioTapIcons";

export function artDriverId(id: DriverId): EarthForceDriverId {
  return id === "temperate-forest" ? "temperate-boreal" : id;
}

export function artRankId(id: ScoreRankId): NaturalistRankId {
  return id === "field-naturalist" ? "biome-cartographer" : id;
}

const CAREER_CREST: Record<string, NaturalistRankId> = {
  "trail-scribe": "trail-scribe",
  "ridge-walker": "ridge-scout",
  "canopy-reader": "habitat-reader",
  "range-mapper": "biome-cartographer",
  "realm-naturalist": "biome-cartographer",
  "field-naturalist": "chief-naturalist",
};

export function careerRankCrestId(id: string): NaturalistRankId {
  return CAREER_CREST[id] ?? "trail-scribe";
}
