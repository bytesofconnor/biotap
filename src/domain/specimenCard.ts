import { findSpoilerTokens, sanitizeSpoilerText } from "@/domain/spoiler";
import type { ConservationStatus, Species, TaxonGroup } from "@/domain/types";

export const LATIN_GEOGRAPHIC_EPITHETS = [
  "galapagoensis",
  "madagascariensis",
  "australis",
  "chinensis",
  "japonicus",
  "brasiliensis",
  "africanus",
  "indicus",
  "americanus",
  "sibirica",
  "sandvicensis",
] as const;

const TAXON_LABEL: Record<TaxonGroup, string> = {
  Mammals: "Mammal",
  Birds: "Bird",
  "Reptiles & Amphibians": "Reptile & Amphibian",
  "Marine & Plants": "Marine & Plant",
};

export function taxonBadgeLabel(taxon: TaxonGroup): string {
  return TAXON_LABEL[taxon];
}

export function specimenEcologicalTrait(species: Species): string {
  const biome = sanitizeSpoilerText(species.fieldNote.biome || species.biomeCue);
  const climate = sanitizeSpoilerText(species.fieldNote.climate);
  const parts = [biome, climate].filter((part) => part.length > 0);
  if (parts.length > 0) return parts.join(" · ");
  return sanitizeSpoilerText(species.fieldHook) || "Distinctive form and ecological specialist";
}

export function preGuessSpecimenCardText(species: Species): string {
  return [
    species.commonName,
    taxonBadgeLabel(species.taxon),
    species.conservation,
    species.fieldHook,
    specimenEcologicalTrait(species),
  ].join(" · ");
}

export function specimenCardSpoilerIssues(species: Species): string[] {
  const issues: string[] = [];
  const trait = specimenEcologicalTrait(species);
  const dossier = [species.fieldHook, trait, taxonBadgeLabel(species.taxon), species.conservation].join(" · ");
  for (const token of findSpoilerTokens(dossier)) {
    issues.push(`dossier spoiler: ${token}`);
  }
  const card = preGuessSpecimenCardText(species).toLowerCase();
  if (card.includes(species.binomial.toLowerCase())) {
    issues.push("scientific name leaked pre-reveal");
  }
  for (const epithet of LATIN_GEOGRAPHIC_EPITHETS) {
    if (card.includes(epithet)) issues.push(`latin epithet: ${epithet}`);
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
