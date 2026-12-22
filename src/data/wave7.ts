import type { ConservationStatus, RangeGeoJSON, Species } from "@/domain/types";
import wave7Audit from "./wave7-audit.json";
import wave7Ranges from "./wave7-ranges.json";

export type IucnCode = "LC" | "NT" | "VU" | "EN" | "CR" | "EW" | "EX" | "DD";

export type Wave7AuditRow = {
  id: string;
  scientificName: string;
  canonicalName: string;
  gbifTaxonKey: number | null;
  inatTaxonId: number | null;
  iucnStatus: IucnCode | null;
  gbifObservations: number | null;
  inatObservations: number | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  notes: string[];
};

const IUCN_LABEL: Record<IucnCode, ConservationStatus> = {
  LC: "Least Concern",
  NT: "Near Threatened",
  VU: "Vulnerable",
  EN: "Endangered",
  CR: "Critically Endangered",
  EW: "Extinct in the Wild",
  EX: "Extinct in the Wild",
  DD: "Status unverified",
};

const TAXONOMY_FIXES: Record<string, string> = {
  vicuna: "Vicugna vicugna",
  rafflesia: "Rafflesia arnoldi",
  kakapo: "Strigops habroptila",
  "galapagos-tortoise": "Chelonoidis niger complex",
};

export const WAVE7_RANGES = wave7Ranges as Record<string, RangeGeoJSON>;
export const WAVE7_AUDIT = wave7Audit as Wave7AuditRow[];
export const WAVE7_AUDIT_BY_ID: Record<string, Wave7AuditRow> = Object.fromEntries(
  WAVE7_AUDIT.map((row) => [row.id === "galapagos-marine-iguana" ? "marine-iguana" : row.id, row]),
);

export const WAVE7_RANGE_IDS = Object.keys(WAVE7_RANGES);

function provenanceLabel(row: Wave7AuditRow | undefined): string {
  if (!row) return "Catalog field record";
  if (row.iucnStatus) return "GBIF · iNaturalist · IUCN verified";
  return "GBIF · iNaturalist · Status unverified";
}

export function applyWave7Science<T extends {
  id: string;
  binomial: string;
  whyHere: string;
  conservation: ConservationStatus;
  fieldNote: { binomial: string; body: string };
}>(raw: T): T & Pick<Species, "gbifTaxonKey" | "inatTaxonId" | "iucnCode" | "scienceConfidence" | "provenanceLabel" | "accuracyNote"> {
  const row = WAVE7_AUDIT_BY_ID[raw.id];
  const binomial = TAXONOMY_FIXES[raw.id] ?? raw.binomial;
  const conservation = row
    ? row.iucnStatus
      ? IUCN_LABEL[row.iucnStatus]
      : "Status unverified"
    : raw.conservation;
  const accuracyNote =
    raw.id === "wild-bactrian-camel"
      ? "Accuracy note: IUCN Endangered. GBIF has no species-level occurrence count for Camelus ferus, so this range is not GBIF-verified."
      : row?.confidence === "LOW"
        ? row.notes[0]
        : undefined;

  return {
    ...raw,
    binomial,
    whyHere: raw.whyHere.replaceAll("Rafflesia arnoldii", "Rafflesia arnoldi").replaceAll("Lama vicugna", "Vicugna vicugna"),
    conservation,
    fieldNote: {
      ...raw.fieldNote,
      binomial,
      body:
        raw.id === "wild-bactrian-camel" && accuracyNote && !raw.fieldNote.body.includes("GBIF has no species-level")
          ? `${raw.fieldNote.body} ${accuracyNote}`
          : raw.fieldNote.body,
    },
    gbifTaxonKey: row?.gbifTaxonKey ?? null,
    inatTaxonId: row?.inatTaxonId ?? null,
    iucnCode: row ? row.iucnStatus : undefined,
    scienceConfidence: row?.confidence,
    provenanceLabel: provenanceLabel(row),
    accuracyNote,
  };
}
