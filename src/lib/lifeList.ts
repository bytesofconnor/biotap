export const LIFE_LIST_STORAGE_KEY = "biotap_life_list_v1";
export const LIFE_LIST_KEY = LIFE_LIST_STORAGE_KEY;
export const LIFE_LIST_EVENT = "biotap-life-list";
export const LIFE_LIST_PHOTO_MAX_EDGE = 960;
export const LIFE_LIST_PHOTO_MAX_BYTES = 200 * 1024;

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
  photoStorageId?: string;
  isFieldDiscovery?: boolean;
  taxonomy?: LifeListTaxonomy;
  updatedAt: number;
};

export type LifeListRecord = Record<string, LifeListEntry>;
export type LifeListMap = LifeListRecord;

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedMap: LifeListMap = {};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSightingType(value: unknown): value is LifeListSightingType {
  return value === "wild" || value === "zoo";
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function cleanText(value: unknown, max: number): string | undefined {
  const raw = asOptionalString(value);
  if (!raw) return undefined;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (!cleaned) return undefined;
  return cleaned.slice(0, max);
}

function isPhotoUrl(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("data:image/") || value.startsWith("https://"));
}

export function parseLifeListEntry(value: unknown): LifeListEntry | null {
  if (!isRecord(value)) return null;
  if (typeof value.speciesSlug !== "string" || !value.speciesSlug.trim()) return null;
  if (typeof value.commonName !== "string" || !value.commonName.trim()) return null;
  if (typeof value.scientificName !== "string" || !value.scientificName.trim()) return null;
  if (!isSightingType(value.sightingType)) return null;
  if (typeof value.updatedAt !== "number" || !Number.isFinite(value.updatedAt)) return null;

  const taxonomyRaw = value.taxonomy;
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
    speciesSlug: value.speciesSlug.trim(),
    commonName: value.commonName.trim(),
    scientificName: value.scientificName.trim(),
    sightingType: value.sightingType,
    sightedDate: asOptionalString(value.sightedDate),
    location: asOptionalString(value.location),
    note: asOptionalString(value.note),
    photoDataUrl: isPhotoUrl(value.photoDataUrl) ? value.photoDataUrl : undefined,
    photoStorageId: asOptionalString(value.photoStorageId),
    isFieldDiscovery: value.isFieldDiscovery === true ? true : undefined,
    taxonomy,
    updatedAt: value.updatedAt,
  };
}

export function recoverLifeListEntry(value: unknown): LifeListEntry | null {
  if (!isRecord(value)) return null;
  const speciesSlug = cleanText(value.speciesSlug, 80);
  const commonName = cleanText(value.commonName, 80);
  const scientificName = cleanText(value.scientificName, 120);
  const sightingType = value.sightingType === "zoo" ? "zoo" : value.sightingType === "wild" ? "wild" : null;
  const updatedAt = typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt) ? value.updatedAt : 0;
  if (!speciesSlug || !commonName || !scientificName || !sightingType) return null;
  const taxonomyRaw = isRecord(value.taxonomy) ? value.taxonomy : null;
  const taxonomy = taxonomyRaw
    ? {
        className: cleanText(taxonomyRaw.className, 60),
        order: cleanText(taxonomyRaw.order, 60),
        family: cleanText(taxonomyRaw.family, 60),
      }
    : undefined;
  return {
    speciesSlug,
    commonName,
    scientificName,
    sightingType,
    sightedDate: cleanText(value.sightedDate, 32),
    location: cleanText(value.location, 120),
    note: cleanText(value.note, 180),
    photoDataUrl: isPhotoUrl(value.photoDataUrl) ? value.photoDataUrl : undefined,
    photoStorageId: cleanText(value.photoStorageId, 80),
    isFieldDiscovery: value.isFieldDiscovery === true ? true : undefined,
    taxonomy,
    updatedAt,
  };
}

export function parseLifeListRecord(value: unknown): LifeListRecord {
  if (!isRecord(value)) return {};
  const next: LifeListRecord = {};
  for (const [key, entry] of Object.entries(value)) {
    const parsed = parseLifeListEntry(entry);
    if (!parsed) continue;
    next[parsed.speciesSlug || key] = parsed;
  }
  return next;
}

export function recoverLifeListMap(value: unknown): LifeListMap {
  if (!isRecord(value)) return {};
  const next: LifeListMap = {};
  for (const [key, entry] of Object.entries(value)) {
    const recovered = recoverLifeListEntry(entry);
    if (!recovered) continue;
    next[recovered.speciesSlug || key] = recovered;
  }
  return next;
}

function readRaw(): string | null {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(LIFE_LIST_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function loadLifeList(): LifeListMap {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedMap;
  cachedRaw = raw;
  if (!raw) {
    cachedMap = {};
    return cachedMap;
  }
  try {
    cachedMap = recoverLifeListMap(JSON.parse(raw) as unknown);
  } catch {
    cachedMap = {};
  }
  return cachedMap;
}

export function readLifeList(): LifeListRecord {
  return loadLifeList();
}

export function loadLifeListServerSnapshot(): LifeListMap {
  return {};
}

function emitLifeListChange(): void {
  listeners.forEach((listener) => listener());
  if (!canUseStorage()) return;
  window.dispatchEvent(new Event("biotap-storage"));
  window.dispatchEvent(new Event(LIFE_LIST_EVENT));
}

export function subscribeLifeList(listener: () => void): () => void {
  listeners.add(listener);
  if (canUseStorage()) {
    window.addEventListener("storage", listener);
    window.addEventListener(LIFE_LIST_EVENT, listener);
    window.addEventListener("biotap-storage", listener);
  }
  return () => {
    listeners.delete(listener);
    if (canUseStorage()) {
      window.removeEventListener("storage", listener);
      window.removeEventListener(LIFE_LIST_EVENT, listener);
      window.removeEventListener("biotap-storage", listener);
    }
  };
}

export function saveLifeList(map: LifeListMap): boolean {
  if (!canUseStorage()) return false;
  try {
    const raw = JSON.stringify(map);
    window.localStorage.setItem(LIFE_LIST_STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedMap = map;
    emitLifeListChange();
    return true;
  } catch {
    return false;
  }
}

export function writeLifeList(record: LifeListRecord): void {
  saveLifeList(recoverLifeListMap(record));
}

export function getLifeListEntry(speciesSlug: string): LifeListEntry | null {
  return loadLifeList()[speciesSlug] ?? null;
}

export function upsertLifeListEntry(entry: LifeListEntry): LifeListMap {
  const recovered = recoverLifeListEntry({ ...entry, updatedAt: entry.updatedAt || Date.now() });
  if (!recovered) return loadLifeList();
  const next = { ...loadLifeList(), [recovered.speciesSlug]: recovered };
  if (!saveLifeList(next)) {
    const withoutPhoto = { ...recovered, photoDataUrl: undefined };
    const fallback = { ...loadLifeList(), [recovered.speciesSlug]: withoutPhoto };
    saveLifeList(fallback);
    return fallback;
  }
  return next;
}

export function stampLifeListEntry(entry: LifeListEntry): LifeListRecord {
  const recovered = recoverLifeListEntry(entry);
  if (!recovered) return loadLifeList();
  return upsertLifeListEntry(recovered);
}

export function stampLifeListSighting(
  input: Omit<LifeListEntry, "updatedAt"> & { updatedAt?: number },
): LifeListEntry | null {
  const entry = recoverLifeListEntry({ ...input, updatedAt: input.updatedAt ?? Date.now() });
  if (!entry) return null;
  upsertLifeListEntry(entry);
  return getLifeListEntry(entry.speciesSlug);
}

export function removeLifeListEntry(speciesSlug: string): LifeListMap {
  const current = loadLifeList();
  if (!(speciesSlug in current)) return current;
  const next = { ...current };
  delete next[speciesSlug];
  saveLifeList(next);
  return next;
}

export function mergeLifeListMaps(local: LifeListMap, remote: LifeListMap): LifeListMap {
  const next: LifeListMap = { ...local };
  for (const [slug, remoteEntry] of Object.entries(remote)) {
    const existing = next[slug];
    if (!existing || remoteEntry.updatedAt >= existing.updatedAt) {
      next[slug] = {
        ...remoteEntry,
        photoDataUrl: remoteEntry.photoDataUrl ?? existing?.photoDataUrl,
        photoStorageId: remoteEntry.photoStorageId ?? existing?.photoStorageId,
      };
    }
  }
  return next;
}

export function replaceLifeList(map: LifeListMap): void {
  saveLifeList(recoverLifeListMap(map));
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

function dataUrlByteLength(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.ceil((base64.length * 3) / 4);
}

export async function compressFieldPhoto(file: File): Promise<{ dataUrl: string; blob: Blob }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LIFE_LIST_PHOTO_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Could not compress that photo.");
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42, 0.32];
  let blob: Blob | null = null;
  for (const quality of qualities) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.size <= LIFE_LIST_PHOTO_MAX_BYTES) break;
  }
  if (!blob) throw new Error("Could not compress that photo.");
  if (blob.size > LIFE_LIST_PHOTO_MAX_BYTES) {
    throw new Error("That photo is still too large after compression. Try a closer crop.");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read that photo."));
    reader.readAsDataURL(blob!);
  });
  if (dataUrlByteLength(dataUrl) > LIFE_LIST_PHOTO_MAX_BYTES * 1.4) {
    throw new Error("That photo is still too large after compression. Try a closer crop.");
  }
  return { dataUrl, blob };
}

export function stampYear(entry: LifeListEntry | null | undefined, fallbackYear = new Date().getFullYear()): string {
  const raw = entry?.sightedDate?.trim();
  if (raw && /^\d{4}/.test(raw)) return raw.slice(0, 4);
  return String(fallbackYear);
}

export function resetLifeListCacheForTests(): void {
  cachedRaw = null;
  cachedMap = {};
}
