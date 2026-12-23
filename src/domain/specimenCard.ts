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
    taxonBadgeLabel(species),
    species.conservation,
    species.fieldHook,
    specimenEcologicalTrait(species),
  ].join(" · ");
}

export function specimenCardSpoilerIssues(species: Species): string[] {
  const issues: string[] = [];
  const trait = specimenEcologicalTrait(species);
  const dossier = [species.fieldHook, trait, taxonBadgeLabel(species), species.conservation].join(" · ");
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
