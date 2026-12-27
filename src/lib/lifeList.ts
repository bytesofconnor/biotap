export const LIFE_LIST_STORAGE_KEY = "biotap_life_list_v1";

export type LifeListSightingType = "wild" | "zoo";

export type LifeListTaxonomy = {
  className?: string;
  order?: string;
  family?: string;
};

export type LifeListEntry = {
  speciesSlug: string;
  commonName: string;
  scientificName: string;
  sightingType: LifeListSightingType;
  sightedDate?: string;
  location?: string;
  note?: string;
  photoDataUrl?: string;
  isFieldDiscovery?: boolean;
  taxonomy?: LifeListTaxonomy;
  updatedAt: number;
};

export type LifeListRecord = Record<string, LifeListEntry>;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isSightingType(value: unknown): value is LifeListSightingType {
  return value === "wild" || value === "zoo";
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function parseLifeListEntry(value: unknown): LifeListEntry | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.speciesSlug !== "string" || !row.speciesSlug.trim()) return null;
  if (typeof row.commonName !== "string" || !row.commonName.trim()) return null;
  if (typeof row.scientificName !== "string" || !row.scientificName.trim()) return null;
  if (!isSightingType(row.sightingType)) return null;
  if (typeof row.updatedAt !== "number" || !Number.isFinite(row.updatedAt)) return null;

  const taxonomyRaw = row.taxonomy;
  let taxonomy: LifeListTaxonomy | undefined;
  if (taxonomyRaw && typeof taxonomyRaw === "object") {
    const tax = taxonomyRaw as Record<string, unknown>;
    taxonomy = {
      className: asOptionalString(tax.className),
      order: asOptionalString(tax.order),
      family: asOptionalString(tax.family),
    };
  }

  return {
    speciesSlug: row.speciesSlug.trim(),
    commonName: row.commonName.trim(),
    scientificName: row.scientificName.trim(),
    sightingType: row.sightingType,
    sightedDate: asOptionalString(row.sightedDate),
    location: asOptionalString(row.location),
    note: asOptionalString(row.note),
    photoDataUrl: typeof row.photoDataUrl === "string" && row.photoDataUrl.startsWith("data:image/") ? row.photoDataUrl : undefined,
    isFieldDiscovery: row.isFieldDiscovery === true ? true : undefined,
    taxonomy,
    updatedAt: row.updatedAt,
  };
}

export function parseLifeListRecord(value: unknown): LifeListRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const next: LifeListRecord = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    const parsed = parseLifeListEntry(entry);
    if (!parsed) continue;
    next[parsed.speciesSlug || key] = parsed;
  }
  return next;
}

export function readLifeList(): LifeListRecord {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(LIFE_LIST_STORAGE_KEY);
    if (!raw) return {};
    return parseLifeListRecord(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

export function writeLifeList(record: LifeListRecord): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(LIFE_LIST_STORAGE_KEY, JSON.stringify(record));
  window.dispatchEvent(new Event("biotap-storage"));
  window.dispatchEvent(new Event("biotap-life-list"));
}

export function stampLifeListEntry(entry: LifeListEntry): LifeListRecord {
  const current = readLifeList();
  const next = { ...current, [entry.speciesSlug]: entry };
  writeLifeList(next);
  return next;
}

export function fieldDiscoverySlug(scientificName: string, commonName: string): string {
  const source = scientificName.trim() || commonName.trim() || "unknown-species";
  const slug = source
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return `field-${slug || "unknown-species"}`;
}
