export const BIO_SCAN_LOCK_THRESHOLD = 85;
export const BIO_SCAN_MAX_PAYLOAD_BYTES = 1_500_000;
export const BIO_SCAN_ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const BIO_SCAN_DEFAULT_MODEL = "google/gemini-2.5-flash";
export const BIO_SCAN_GATEWAY_URL = "https://ai-gateway.vercel.sh/v1/chat/completions";

export type BioScanMimeType = (typeof BIO_SCAN_ALLOWED_MIME)[number];

export type BioScanLookalike = {
  commonName: string;
  scientificName: string;
  confidence: number;
  distinguishingMark: string;
};

export type BioScanPrimary = {
  commonName: string;
  scientificName: string;
  className: string;
  order: string;
  family: string;
  confidence: number;
  keyFieldMarks: string[];
  habitatNote: string;
};

export type BioScanModelResult = {
  isWildlife: boolean;
  primary: BioScanPrimary;
  lookalikes: BioScanLookalike[];
};

export type BioScanCatalogMatch = {
  slug: string;
  catalogNumber: string;
  commonName: string;
  scientificName: string;
  className: string;
  order: string;
  family: string;
  taxon: string;
  conservation: string;
  biome: string;
};

export type BioScanEnrichedLookalike = BioScanLookalike & {
  matchedSpeciesSlug: string | null;
  catalog: BioScanCatalogMatch | null;
};

export type BioScanApiSuccess = {
  ok: true;
  isWildlife: boolean;
  primary: BioScanPrimary;
  lookalikes: BioScanEnrichedLookalike[];
  matchedSpeciesSlug: string | null;
  catalog: BioScanCatalogMatch | null;
  lockReady: boolean;
};

export type BioScanApiError = {
  ok: false;
  error: string;
  code: "SCAN_UNAVAILABLE" | "INVALID_PAYLOAD" | "RATE_LIMITED" | "UPSTREAM_FAILED";
};

export function normalizeTaxonName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function clampConfidence(value: unknown): number {
  const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isFinite(numeric)) return 0;
  return Math.max(0, Math.min(100, Math.round(numeric)));
}

function asTrimmedString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asStringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asTrimmedString(item))
    .filter(Boolean)
    .slice(0, limit);
}

export function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("Model response did not contain JSON");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as unknown;
}

export function parseBioScanModelResult(value: unknown): BioScanModelResult {
  if (!value || typeof value !== "object") {
    throw new Error("Model JSON was not an object");
  }
  const row = value as Record<string, unknown>;
  const primaryRaw = row.primary && typeof row.primary === "object" ? (row.primary as Record<string, unknown>) : {};
  const lookalikesRaw = Array.isArray(row.lookalikes) ? row.lookalikes : [];

  const primary: BioScanPrimary = {
    commonName: asTrimmedString(primaryRaw.commonName),
    scientificName: asTrimmedString(primaryRaw.scientificName),
    className: asTrimmedString(primaryRaw.className),
    order: asTrimmedString(primaryRaw.order),
    family: asTrimmedString(primaryRaw.family),
    confidence: clampConfidence(primaryRaw.confidence),
    keyFieldMarks: asStringList(primaryRaw.keyFieldMarks, 6),
    habitatNote: asTrimmedString(primaryRaw.habitatNote),
  };

  const lookalikes: BioScanLookalike[] = lookalikesRaw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const look = item as Record<string, unknown>;
      const commonName = asTrimmedString(look.commonName);
      const scientificName = asTrimmedString(look.scientificName);
      if (!commonName && !scientificName) return null;
      return {
        commonName: commonName || scientificName,
        scientificName: scientificName || commonName,
        confidence: clampConfidence(look.confidence),
        distinguishingMark: asTrimmedString(look.distinguishingMark) || "Compare bill, plumage, and overall silhouette.",
      };
    })
    .filter((item): item is BioScanLookalike => item !== null)
    .slice(0, 3);

  const isWildlife = row.isWildlife === true && Boolean(primary.commonName || primary.scientificName);

  return { isWildlife, primary, lookalikes };
}

export function isAllowedScanMime(value: string): value is BioScanMimeType {
  return (BIO_SCAN_ALLOWED_MIME as readonly string[]).includes(value);
}

export function decodeScanImageBase64(imageBase64: string): { mimeFromDataUrl: string | null; bytes: number; payload: string } {
  const trimmed = imageBase64.trim();
  const dataUrl = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  const payload = (dataUrl?.[2] ?? trimmed).replace(/\s+/g, "");
  if (!payload || !/^[A-Za-z0-9+/]+=*$/.test(payload)) {
    throw new Error("imageBase64 is not valid base64");
  }
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  const bytes = Math.floor((payload.length * 3) / 4) - padding;
  return { mimeFromDataUrl: dataUrl?.[1] ?? null, bytes, payload };
}

export function bioScanModelId(): string {
  const override = process.env.BIOTAP_SCAN_MODEL?.trim();
  return override || BIO_SCAN_DEFAULT_MODEL;
}

export function bioScanSystemPrompt(): string {
  return [
    "You are a careful field naturalist identifying wildlife from a photograph.",
    "Return ONLY strict JSON with this shape:",
    "{",
    '  "isWildlife": boolean,',
    '  "primary": {',
    '    "commonName": string,',
    '    "scientificName": string,',
    '    "className": string,',
    '    "order": string,',
    '    "family": string,',
    '    "confidence": number,',
    '    "keyFieldMarks": string[],',
    '    "habitatNote": string',
    "  },",
    '  "lookalikes": [{ "commonName": string, "scientificName": string, "confidence": number, "distinguishingMark": string }]',
    "}",
    "Rules:",
    "- confidence is 0-100 and must be honest. Do not inflate certainty.",
    "- If the photo is not a wild animal or plant, or is too blurry/occluded to identify, set isWildlife false and confidence below 40.",
    "- Always include 2-3 lookalikes when isWildlife is true, each with one concrete distinguishing field mark.",
    "- Prefer binomial scientific names.",
    "- Never claim a species is confirmed unless visible field marks support it.",
  ].join("\n");
}
