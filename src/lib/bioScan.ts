import { SPECIES_CATALOG } from "@/data";
import type { Species, TaxonGroup } from "@/domain/types";
import {
  BIO_SCAN_LOCK_THRESHOLD,
  normalizeTaxonName,
  type BioScanApiSuccess,
  type BioScanCatalogMatch,
  type BioScanModelResult,
} from "@/lib/bioScanShared";

export {
  BIO_SCAN_ALLOWED_MIME,
  BIO_SCAN_DEFAULT_MODEL,
  BIO_SCAN_GATEWAY_URL,
  BIO_SCAN_LOCK_THRESHOLD,
  BIO_SCAN_MAX_PAYLOAD_BYTES,
  bioScanModelId,
  bioScanSystemPrompt,
  decodeScanImageBase64,
  extractJsonObject,
  isAllowedScanMime,
  parseBioScanModelResult,
} from "@/lib/bioScanShared";
export type {
  BioScanApiError,
  BioScanApiSuccess,
  BioScanCatalogMatch,
  BioScanEnrichedLookalike,
  BioScanLookalike,
  BioScanMimeType,
  BioScanModelResult,
  BioScanPrimary,
} from "@/lib/bioScanShared";

const AMPHIBIAN_ORDERS = new Set(["anura", "caudata", "gymnophiona", "urodela"]);
const CARTILAGE_ORDERS = new Set([
  "carcharhiniformes",
  "lamniformes",
  "orectolobiformes",
  "rajiformes",
  "myliobatiformes",
  "heterodontiformes",
  "squaliformes",
  "squatiniformes",
  "pristiophoriformes",
  "torpediniformes",
  "rhinopristiformes",
]);
const PLANT_HINTS = ["magnoli", "pinales", "arecales", "poales", "fabales", "rosales", "asterales"];

export function catalogNumberForIndex(index: number): string {
  return String(index + 1).padStart(3, "0");
}

export function classNameForSpecies(species: Pick<Species, "taxon" | "fieldNote">): string {
  const order = species.fieldNote.order.trim().toLowerCase();
  if (species.taxon === "Birds") return "Aves";
  if (species.taxon === "Mammals") return "Mammalia";
  if (species.taxon === "Reptiles & Amphibians") {
    return AMPHIBIAN_ORDERS.has(order) ? "Amphibia" : "Reptilia";
  }
  if (CARTILAGE_ORDERS.has(order)) return "Chondrichthyes";
  if (PLANT_HINTS.some((hint) => order.includes(hint))) return "Magnoliopsida";
  return "Actinopterygii";
}

export function catalogMatchFromSpecies(species: Species, index: number): BioScanCatalogMatch {
  return {
    slug: species.id,
    catalogNumber: catalogNumberForIndex(index),
    commonName: species.commonName,
    scientificName: species.binomial,
    className: classNameForSpecies(species),
    order: species.fieldNote.order,
    family: species.fieldNote.family,
    taxon: species.taxon,
    conservation: species.conservation,
    biome: species.fieldNote.biome,
  };
}

export function matchCatalogSpecies(
  scientificName: string,
  commonName: string,
  catalog: readonly Species[] = SPECIES_CATALOG,
): BioScanCatalogMatch | null {
  const scientific = normalizeTaxonName(scientificName);
  const common = normalizeTaxonName(commonName);

  if (scientific) {
    const byBinomial = catalog.findIndex((species) => normalizeTaxonName(species.binomial) === scientific);
    if (byBinomial >= 0) return catalogMatchFromSpecies(catalog[byBinomial]!, byBinomial);
  }

  if (common) {
    const byCommon = catalog.findIndex((species) => normalizeTaxonName(species.commonName) === common);
    if (byCommon >= 0) return catalogMatchFromSpecies(catalog[byCommon]!, byCommon);
  }

  return null;
}

export function enrichBioScanResult(result: BioScanModelResult): BioScanApiSuccess {
  const catalog = result.isWildlife
    ? matchCatalogSpecies(result.primary.scientificName, result.primary.commonName)
    : null;
  const lookalikes = result.lookalikes.map((lookalike) => {
    const match = matchCatalogSpecies(lookalike.scientificName, lookalike.commonName);
    return {
      ...lookalike,
      matchedSpeciesSlug: match?.slug ?? null,
      catalog: match,
    };
  });

  return {
    ok: true,
    isWildlife: result.isWildlife,
    primary: result.primary,
    lookalikes,
    matchedSpeciesSlug: catalog?.slug ?? null,
    catalog,
    lockReady: Boolean(result.isWildlife && catalog && result.primary.confidence >= BIO_SCAN_LOCK_THRESHOLD),
  };
}

export type { TaxonGroup };
