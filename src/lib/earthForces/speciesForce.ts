import { EARTH_FORCES_GEO } from "@/data/earthForcesGeo";
import { haversineKm, rangeCentroid } from "@/domain/geo";
import type { LngLat, Species } from "@/domain/types";
import { driverForSpecies, forceCategoryForDriver, type ForceType } from "@/lib/earthForces/drivers";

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

function displayNameFor(name: string, forceType: ForceType): string {
  if (forceType === "cold_current" && !/cold/i.test(name)) {
    return `${name.replace(/ Current$/i, "")} Cold Current`;
  }
  if (forceType === "warm_current" && !/warm/i.test(name)) {
    // Avoid "Kuroshio Current Warm Current"; leave names that don't end in Current as-is.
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

function nearestKm(origin: LngLat, points: LngLat[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (const point of points) best = Math.min(best, haversineKm(origin, point));
  return best;
}

export function primaryForceForSpecies(species: Species): EarthForceFeature | null {
  const driver = driverForSpecies(species);
  const category = forceCategoryForDriver(driver.driverId);
  if (!category) return null;
  const types: ForceType[] =
    category === "currents"
      ? driver.driverId === "polar-ice"
        ? ["cold_current"]
        : ["cold_current", "warm_current"]
      : category === "trench"
        ? ["trench"]
        : ["uplift"];
  const origin = rangeCentroid(species.range);
  let best: EarthForceFeature | null = null;
  let bestKm = Number.POSITIVE_INFINITY;
  for (const feature of EARTH_FORCE_FEATURES) {
    if (!types.includes(feature.forceType)) continue;
    const km = nearestKm(origin, feature.points);
    if (km < bestKm) {
      best = feature;
      bestKm = km;
    }
  }
  return best;
}

export function forceCalloutCopy(species: Species): {
  name: string;
  color: string;
  explanation: string;
  featureId: string | null;
} {
  const driver = driverForSpecies(species);
  const feature = primaryForceForSpecies(species);
  if (!feature) {
    return {
      name: driver.label,
      color: driver.meta.color,
      explanation: driver.why,
      featureId: null,
    };
  }
  return {
    name: feature.displayName,
    color: feature.color,
    explanation:
      feature.id === "humboldt-current"
        ? "Cold, nutrient-rich water reaches the equator here"
        : feature.summary || driver.why,
    featureId: feature.id,
  };
}
