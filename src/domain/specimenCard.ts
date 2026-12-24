import { rangeAreaKm2 } from "@/domain/geo";
import { findSpoilerTokens, sanitizeSpoilerText } from "@/domain/spoiler";
import type { ConservationStatus, Species, TaxonGroup } from "@/domain/types";
import { driverForSpecies } from "@/lib/earthForces/drivers";

/**
 * Latin specific epithets that encode a place (continent, country, region, ocean).
 * Single source of truth for pre-guess binomial omission.
 */
export const LATIN_GEOGRAPHIC_EPITHETS = [
  "africana",
  "africanus",
  "americana",
  "americanus",
  "andinus",
  "antarctica",
  "antarcticus",
  "arctica",
  "arcticus",
  "australis",
  "brasiliensis",
  "californianus",
  "californica",
  "caripensis",
  "celebensis",
  "chinensis",
  "galapagoensis",
  "galapagensis",
  "indicus",
  "japonensis",
  "japonicus",
  "javanica",
  "javanicus",
  "komodoensis",
  "lapponica",
  "liberiensis",
  "madagascariensis",
  "magellanicus",
  "mexicanum",
  "mexicanus",
  "namaqua",
  "novaehollandiae",
  "patagonicus",
  "patagonum",
  "peruvianus",
  "sandvicensis",
  "scandiacus",
  "senegalensis",
  "sibirica",
  "sibiricus",
  "tatarica",
  "vitiensis",
] as const;

export type RangeFootprintLabel = "Pocket endemic" | "Regional" | "Broad" | "Very wide";

/** km² thresholds for non-microEndemic footprint buckets (deterministic). */
export const RANGE_FOOTPRINT_THRESHOLDS_KM2 = {
  pocket: 100_000,
  regional: 1_000_000,
  broad: 8_000_000,
} as const;

const TAXON_LABEL: Record<TaxonGroup, string> = {
  Mammals: "Mammal",
  Birds: "Bird",
  "Reptiles & Amphibians": "Reptile",
  "Marine & Plants": "Marine",
};

const AMPHIBIAN_ORDERS = new Set(["Urodela", "Anura", "Caudata", "Gymnophiona"]);
const MAMMAL_ORDERS = new Set(["Artiodactyla", "Carnivora", "Cetacea", "Sirenia", "Primates", "Rodentia"]);
const SHARK_ORDERS = new Set([
  "Orectolobiformes",
  "Lamniformes",
  "Carcharhiniformes",
  "Heterodontiformes",
  "Squaliformes",
  "Squatiniformes",
  "Pristiophoriformes",
  "Hexanchiformes",
]);
const FISH_ORDERS = new Set([
  "Tetraodontiformes",
  "Coelacanthiformes",
  "Perciformes",
  "Cypriniformes",
  "Salmoniformes",
  "Anguilliformes",
  "Syngnathiformes",
  "Lophiiformes",
]);
const PLANT_ORDERS = new Set([
  "Cupressales",
  "Malvales",
  "Welwitschiales",
  "Malpighiales",
  "Asparagales",
  "Poales",
  "Arecales",
  "Fabales",
  "Rosales",
  "Ericales",
  "Lamiales",
  "Asterales",
  "Saxifragales",
  "Pinales",
]);
const INSECT_ORDERS = new Set(["Phasmida", "Lepidoptera", "Coleoptera", "Hymenoptera", "Odonata", "Orthoptera"]);

const ELEVATION_MAX = 34;

const ELEVATION_SHORT_FORMS: Array<{ match: RegExp; value: string }> = [
  {
    match: /^About 300–1,500 m limestone plateaus$/i,
    value: "About 300–1,500 m",
  },
  {
    match: /^Sea cliffs from a few meters to a few hundred meters$/i,
    value: "Cliffs to a few 100 m",
  },
  {
    match: /^Lake surface to dives of hundreds of meters$/i,
    value: "Surface; dives of 100s of m",
  },
  {
    match: /^Surface to shallow coastal calving waters$/i,
    value: "Shallow coastal calving waters",
  },
  {
    match: /^Surface to deep dives of several hundred meters$/i,
    value: "Surface; deep dives, 100s of m",
  },
  {
    match: /^Surface to deep dives over 1,000 m$/i,
    value: "Surface to 1,000+ m",
  },
  {
    match: /^Surface to dives of 1,000 m or more under pack ice$/i,
    value: "Surface; dives 1,000 m+",
  },
  {
    match: /^Karst groundwater from near sea level to about 1,000 m$/i,
    value: "Near sea level to 1,000 m",
  },
  {
    match: /^Cave mouths from lowlands to about 2,000 m$/i,
    value: "Lowlands to about 2,000 m",
  },
  {
    match: /^Sea ice and surface waters; dives usually under 300 m$/i,
    value: "Surface waters; under 300 m",
  },
  {
    match: /^Sea level to inland nunataks above 2,000 m$/i,
    value: "Sea level to above 2,000 m",
  },
  {
    match: /^Surface to dives of hundreds of meters$/i,
    value: "Surface; dives of 100s of m",
  },
  {
    match: /^Surface to shallow seabed feeding dives$/i,
    value: "Shallow seabed feeding dives",
  },
  {
    match: /^Lowland deserts to mountain foothills$/i,
    value: "Lowland deserts to foothills",
  },
  {
    match: /^Sea-level coasts to low polar tundra$/i,
    value: "Coasts to low polar tundra",
  },
  {
    match: /^Montane forest, roughly 500 to 3,000 m$/i,
    value: "Montane forest, 500–3,000 m",
  },
];

export function taxonBadgeLabel(species: Species): string {
  if (species.taxon === "Mammals") return "Mammal";
  if (species.taxon === "Birds") return "Bird";

  const order = species.fieldNote.order;
  const name = species.commonName.toLowerCase();

  if (species.taxon === "Reptiles & Amphibians") {
    if (AMPHIBIAN_ORDERS.has(order) || /\b(axolotl|olm|salamander|newt|frog|toad|caecilian)\b/.test(name)) {
      return "Amphibian";
    }
    return "Reptile";
  }

  if (SHARK_ORDERS.has(order) || /\b(shark|ray)\b/.test(name)) return "Shark";
  if (FISH_ORDERS.has(order) || /\b(fish|coelacanth)\b/.test(name)) return "Fish";
  if (MAMMAL_ORDERS.has(order) || /\b(whale|seal|narwhal|dolphin|manatee|walrus|sea lion)\b/.test(name)) {
    return "Mammal";
  }
  if (PLANT_ORDERS.has(order) || /\b(tree|grass|sequoia|baobab|welwitschia|rafflesia|puya)\b/.test(name)) {
    return "Plant";
  }
  if (INSECT_ORDERS.has(order) || /\binsect\b/.test(name)) return "Insect";
  return TAXON_LABEL[species.taxon];
}

export function binomialLeaksGeography(binomial: string): boolean {
  const words = binomial.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  return words.some((word) =>
    (LATIN_GEOGRAPHIC_EPITHETS as readonly string[]).some(
      (epithet) => word === epithet || (epithet.length >= 8 && word.includes(epithet)),
    ),
  );
}

/** Pre-guess: hide only geographic-epithet binomials. Post-reveal: always show. */
export function showBinomialOnSpecimenCard(species: Species, revealed: boolean): boolean {
  if (!species.binomial) return false;
  if (revealed) return true;
  return !binomialLeaksGeography(species.binomial);
}

export function specimenEcologicalTrait(species: Species): string {
  const biome = sanitizeSpoilerText(species.fieldNote.biome || species.biomeCue);
  const climate = sanitizeSpoilerText(species.fieldNote.climate);
  const parts = [biome, climate].filter((part) => part.length > 0);
  if (parts.length > 0) return parts.join(" · ");
  return sanitizeSpoilerText(species.fieldHook) || "Distinctive form and ecological specialist";
}

export function rangeFootprintLabel(species: Species): RangeFootprintLabel {
  const km2 = rangeAreaKm2(species.range);
  if (species.microEndemic || km2 < RANGE_FOOTPRINT_THRESHOLDS_KM2.pocket) return "Pocket endemic";
  if (km2 < RANGE_FOOTPRINT_THRESHOLDS_KM2.regional) return "Regional";
  if (km2 < RANGE_FOOTPRINT_THRESHOLDS_KM2.broad) return "Broad";
  return "Very wide";
}

export function specimenEarthForceLabel(species: Species): string {
  return driverForSpecies(species).label;
}

function finalizeElevationSpec(value: string): string {
  // Keep unit tokens with their numbers so narrow cells do not wrap "700" / "m".
  return value
    .replace(/(\d)\+?\s+m\b/gi, (match) => match.replace(/\s+m\b/i, "\u00a0m"))
    .replace(/\b(below|under|above|about)\s+(\d)/gi, "$1\u00a0$2")
    .trim();
}

export function specimenElevationSpec(species: Species): string {
  const clean = sanitizeSpoilerText(species.fieldNote.elevation).trim();
  if (!clean) return "Band varies";
  if (findSpoilerTokens(clean).length > 0) {
    // Defensive: sanitize should have cleared tokens; never leak.
    const again = sanitizeSpoilerText(clean).trim();
    if (!again) return "Band varies";
  }

  // Curated short forms win even when the raw string is under the max length —
  // some mid-length lines still wrap poorly in the 3-col Field Specs strip.
  for (const entry of ELEVATION_SHORT_FORMS) {
    if (entry.match.test(clean)) return finalizeElevationSpec(entry.value);
  }

  if (clean.length <= ELEVATION_MAX) return finalizeElevationSpec(clean);

  const mostly = clean.match(/\bmostly\s+((?:below|under|above)\s+(?:about\s+)?[\d,]+\s*m)\b/i);
  if (mostly?.[1]) {
    return finalizeElevationSpec(mostly[1].replace(/\babout\s+/i, "").replace(/^./, (c) => c.toUpperCase()));
  }

  if (clean.includes(";")) {
    const parts = clean
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean);
    const head = parts[0];
    const dive = parts.find((part) => /dive/i.test(part));
    if (head && dive) {
      const shortDive = dive
        .replace(/^foraging\s+/i, "")
        .replace(/\bdives?\s+(commonly|usually)\s+(to\s+)?/i, "dives ")
        .replace(/,\s*sometimes deeper$/i, "")
        .trim();
      const combined = `${head}; ${shortDive}`;
      if (combined.length <= ELEVATION_MAX) return finalizeElevationSpec(combined);
      if (shortDive.length <= ELEVATION_MAX) {
        return finalizeElevationSpec(shortDive.replace(/^./, (c) => c.toUpperCase()));
      }
      if (head.length <= ELEVATION_MAX) return finalizeElevationSpec(head);
    }
  }

  const span = clean.match(/\b(?:about\s+)?[\d,]+\s*[–-]\s*[\d,]+\s*m\b/i);
  if (span) {
    const value = /^about\s+/i.test(span[0]) ? `About ${span[0].replace(/^about\s+/i, "")}` : span[0];
    return finalizeElevationSpec(value);
  }

  const bound = clean.match(/\b((?:below|under|above)\s+(?:about\s+)?[\d,]+\s*m)\b/i);
  if (bound?.[1]) {
    return finalizeElevationSpec(bound[1].replace(/\babout\s+/i, "").replace(/^./, (c) => c.toUpperCase()));
  }

  const seaTo = clean.match(/\bsea level to (?:about\s+)?[\d,]+\s*m\b/i);
  if (seaTo) return finalizeElevationSpec(seaTo[0].replace(/^s/, "S"));

  const first = clean.split(/[;,]/)[0]?.trim() ?? "";
  if (first.length > 0 && first.length <= ELEVATION_MAX) return finalizeElevationSpec(first);

  return "Band varies";
}

export type SpecimenFieldSpecs = {
  range: RangeFootprintLabel;
  earthForce: string;
  elevation: string;
};

export function specimenFieldSpecs(species: Species): SpecimenFieldSpecs {
  return {
    range: rangeFootprintLabel(species),
    earthForce: specimenEarthForceLabel(species),
    elevation: specimenElevationSpec(species),
  };
}

export function preGuessSpecimenCardText(species: Species): string {
  const specs = specimenFieldSpecs(species);
  const parts = [
    species.commonName,
    taxonBadgeLabel(species),
    species.conservation,
    species.fieldHook,
    specimenEcologicalTrait(species),
    specs.range,
    specs.earthForce,
    specs.elevation,
  ];
  if (showBinomialOnSpecimenCard(species, false)) {
    parts.splice(1, 0, species.binomial);
  }
  return parts.join(" · ");
}

export function specimenCardSpoilerIssues(species: Species): string[] {
  const issues: string[] = [];
  const trait = specimenEcologicalTrait(species);
  const specs = specimenFieldSpecs(species);
  const dossier = [
    species.fieldHook,
    trait,
    taxonBadgeLabel(species),
    species.conservation,
    specs.range,
    specs.earthForce,
    specs.elevation,
  ].join(" · ");
  for (const token of findSpoilerTokens(dossier)) {
    issues.push(`dossier spoiler: ${token}`);
  }
  for (const token of findSpoilerTokens(specs.elevation)) {
    issues.push(`elevation spoiler: ${token}`);
  }
  for (const token of findSpoilerTokens(specs.earthForce)) {
    issues.push(`earth-force spoiler: ${token}`);
  }
  for (const token of findSpoilerTokens(specs.range)) {
    issues.push(`range spoiler: ${token}`);
  }

  const card = preGuessSpecimenCardText(species).toLowerCase();
  const leaksGeo = binomialLeaksGeography(species.binomial);
  if (leaksGeo && card.includes(species.binomial.toLowerCase())) {
    issues.push("geographic binomial leaked pre-reveal");
  }
  // Common names may legally contain place-derived words (e.g. Namaqua Sandgrouse).
  // Only flag epithets that appear outside the prompt name.
  const cardBeyondPrompt = card.replace(species.commonName.toLowerCase(), " ");
  for (const epithet of LATIN_GEOGRAPHIC_EPITHETS) {
    if (cardBeyondPrompt.includes(epithet)) issues.push(`latin epithet: ${epithet}`);
  }
  return issues;
}

export function conservationTone(status: ConservationStatus): string {
  if (status === "Least Concern") return "border-emerald-300/30 bg-emerald-400/10 text-emerald-200";
  if (status === "Near Threatened") return "border-lime-300/30 bg-lime-400/10 text-lime-100";
  if (status === "Vulnerable") return "border-amber-300/35 bg-amber-400/10 text-amber-100";
  if (status === "Endangered") return "border-orange-300/40 bg-orange-400/10 text-orange-100";
  if (status === "Critically Endangered") return "border-rose-300/40 bg-rose-400/10 text-rose-100";
  return "border-white/15 bg-white/5 text-[var(--ink-secondary)]";
}
