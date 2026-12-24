import { EARTH_FORCES_GEO } from "@/data/earthForcesGeo";
import { rangeCentroid } from "@/domain/geo";
import { speciesHabitatHook } from "@/domain/reveal-copy";
import type { LngLat, Species } from "@/domain/types";
import { driverForSpecies, type ForceType } from "@/lib/earthForces/drivers";

export type EarthForceFeature = {
  id: string;
  name: string;
  displayName: string;
  forceType: ForceType;
  color: string;
  summary: string;
  points: LngLat[];
};

const FORCE_COLORS: Record<ForceType, string> = {
  cold_current: "#67e8f9",
  warm_current: "#fb9278",
  trench: "#f0b35a",
  uplift: "#d97757",
};

/**
 * Verified species → overlay feature links. Only attach a named current, trench,
 * or uplift when catalog whyHere / curated driver copy supports that feature.
 * Cosmopolitan or basin-mismatched species stay unlinked and use driver copy.
 */
export const SPECIES_FORCE_LINKS: Record<string, string> = {
  "marine-iguana": "humboldt-current",
  "galapagos-penguin": "humboldt-current",
  "galapagos-tortoise": "humboldt-current",
  "blue-footed-booby": "humboldt-current",
  "humboldt-penguin": "humboldt-current",
  welwitschia: "benguela-current",
  vaquita: "california-current",
  "wandering-albatross": "antarctic-circumpolar-current",
  "emperor-penguin": "antarctic-circumpolar-current",
  "snow-petrel": "antarctic-circumpolar-current",
  "weddell-seal": "antarctic-circumpolar-current",
  "leopard-seal": "antarctic-circumpolar-current",
  "antarctic-hair-grass": "antarctic-circumpolar-current",
  "king-penguin": "antarctic-circumpolar-current",
  "southern-right-whale": "antarctic-circumpolar-current",
  "rhinoceros-hornbill": "wallaces-line",
  "bornean-orangutan": "wallaces-line",
  "proboscis-monkey": "wallaces-line",
  "greater-bird-of-paradise": "wallaces-line",
  "philippine-eagle": "wallaces-line",
  babirusa: "wallaces-line",
  "spectral-tarsier": "wallaces-line",
  "komodo-dragon": "wallaces-line",
  maleo: "wallaces-line",
  "lowland-anoa": "wallaces-line",
  "andean-condor": "andes-spine",
  "andean-cock-of-the-rock": "andes-spine",
  vicuna: "andes-spine",
  "spectacled-bear": "andes-spine",
  "andean-flamingo": "andes-spine",
  "puya-raimondii": "andes-spine",
  "american-bison": "rocky-mountains-sierra-nevada",
  pronghorn: "rocky-mountains-sierra-nevada",
  "giant-sequoia": "rocky-mountains-sierra-nevada",
  "mountain-gorilla": "east-african-rift",
  gelada: "east-african-rift",
  "red-panda": "himalaya-tibetan-arc",
  "himalayan-monal": "himalaya-tibetan-arc",
  "snow-leopard": "himalaya-tibetan-arc",
  "goitered-gazelle": "himalaya-tibetan-arc",
  "saiga-antelope": "himalaya-tibetan-arc",
  kea: "southern-alps-nz",
};

const COSMOPOLITAN_OR_MISMATCHED = new Set([
  "whale-shark",
  "ocean-sunfish",
  "leatherback-sea-turtle",
  "blue-whale",
  "atlantic-puffin",
  "stellers-sea-eagle",
  "magellanic-penguin",
  "bar-tailed-godwit",
]);

function displayNameFor(name: string, forceType: ForceType): string {
  if (forceType === "cold_current" && !/cold/i.test(name)) {
    return `${name.replace(/ Current$/i, "")} Cold Current`;
  }
  if (forceType === "warm_current" && !/warm/i.test(name)) {
    if (/ Current$/i.test(name)) return `${name.replace(/ Current$/i, "")} Warm Current`;
    return name;
  }
  return name;
}

function linePoints(geometry: (typeof EARTH_FORCES_GEO)[number]["geometry"]): LngLat[] {
  if (geometry.type === "LineString") {
    return geometry.coordinates.map(([lng, lat]) => ({ lng, lat }));
  }
  return geometry.coordinates.flatMap((line) => line.map(([lng, lat]) => ({ lng, lat })));
}

export const EARTH_FORCE_FEATURES: EarthForceFeature[] = EARTH_FORCES_GEO.map((feature) => ({
  id: feature.id,
  name: feature.name,
  displayName: displayNameFor(feature.name, feature.forceType),
  forceType: feature.forceType,
  color: FORCE_COLORS[feature.forceType],
  summary: feature.summary,
  points: linePoints(feature.geometry),
}));

const FEATURE_BY_ID = new Map(EARTH_FORCE_FEATURES.map((feature) => [feature.id, feature]));

export function primaryForceForSpecies(species: Species): EarthForceFeature | null {
  if (COSMOPOLITAN_OR_MISMATCHED.has(species.id)) return null;
  const linked = SPECIES_FORCE_LINKS[species.id];
  if (linked) return FEATURE_BY_ID.get(linked) ?? null;

  const driver = driverForSpecies(species);
  const origin = rangeCentroid(species.range);
  if (driver.driverId === "polar-ice" && origin.lat <= -40) {
    return FEATURE_BY_ID.get("antarctic-circumpolar-current") ?? null;
  }
  return null;
}

export function speciesForceExplanation(species: Species): string {
  const driver = driverForSpecies(species);
  const habitat = speciesHabitatHook(species.whyHere);
  const driverWhy = driver.why.trim();
  const habitatish =
    /\b(range|ranges|live|lives|living|found|native|across|grows|grow|breed|breeds|nest|nests|occur|occurs|follow|follows|inhabit|endemic)\b/i.test(
      driverWhy,
    );
  if (habitatish) return driverWhy;
  return habitat || driverWhy || driver.meta.blurb;
}

export function forceCalloutCopy(species: Species): {
  name: string;
  color: string;
  explanation: string;
  featureId: string | null;
  featureSummary: string | null;
} {
  const driver = driverForSpecies(species);
  const feature = primaryForceForSpecies(species);
  const explanation = speciesForceExplanation(species);
  if (!feature) {
    return {
      name: driver.label,
      color: driver.meta.color,
      explanation,
      featureId: null,
      featureSummary: null,
    };
  }
  return {
    name: feature.displayName,
    color: feature.color,
    explanation,
    featureId: feature.id,
    featureSummary: feature.id === "humboldt-current" ? "Cold, nutrient-rich water reaches the equator here" : feature.summary,
  };
}

export function speciesForceCoverage(speciesList: Species[]): {
  total: number;
  linkedFeature: number;
  driverFallback: number;
  whyHere: number;
  curatedDriver: number;
} {
  let linkedFeature = 0;
  let whyHere = 0;
  for (const species of speciesList) {
    if (species.whyHere?.trim()) whyHere += 1;
    if (primaryForceForSpecies(species)) linkedFeature += 1;
  }
  return {
    total: speciesList.length,
    linkedFeature,
    driverFallback: speciesList.length - linkedFeature,
    whyHere,
    curatedDriver: speciesList.length,
  };
}
