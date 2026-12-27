import { hashString, mulberry32 } from "@/domain/daily";

export const CHALLENGE_VERSION = 1;
export const DEFAULT_CHALLENGER_HANDLE = "A Naturalist";
export const MAX_HANDLE_LENGTH = 16;

export type ChallengePayload = {
  version: 1;
  speciesIds: [string, string, string, string, string];
  roundScores: [number, number, number, number, number];
  totalScore: number;
  handle: string;
  nonce: number;
};

export type ChallengeDecodeResult =
  | { ok: true; payload: ChallengePayload }
  | { ok: false; error: string };

const INVALID_TOKEN_MESSAGE = "This challenge link is invalid or corrupted.";

export function sanitizeHandle(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_CHALLENGER_HANDLE;
  const cleaned = raw
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} .'-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_HANDLE_LENGTH);
  return cleaned || DEFAULT_CHALLENGER_HANDLE;
}

function isScore(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100;
}

function isTotal(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1000;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const base64 = typeof btoa === "function" ? btoa(binary) : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(token: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null;
  const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
  try {
    if (typeof atob === "function") {
      const binary = atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    }
    return new Uint8Array(Buffer.from(padded, "base64"));
  } catch {
    return null;
  }
}

export function encodeChallenge(input: {
  speciesIds: string[];
  roundScores: number[];
  totalScore: number;
  handle?: string;
  nonce?: number;
}): string {
  if (input.speciesIds.length !== 5 || input.roundScores.length !== 5) {
    throw new Error("A challenge needs exactly 5 species and 5 round scores");
  }
  const payload = {
    v: CHALLENGE_VERSION,
    i: input.speciesIds,
    s: input.roundScores.map((score) => Math.max(0, Math.min(100, Math.round(score)))),
    t: Math.max(0, Math.min(1000, Math.round(input.totalScore))),
    h: sanitizeHandle(input.handle),
    n: input.nonce ?? 0,
  };
  const json = JSON.stringify(payload);
  return `v1.${bytesToBase64Url(new TextEncoder().encode(json))}`;
}

export function decodeChallenge(token: string | null | undefined): ChallengeDecodeResult {
  if (!token || typeof token !== "string") {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  const trimmed = token.trim();
  if (!trimmed.startsWith("v1.")) {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  const bytes = base64UrlToBytes(trimmed.slice(3));
  if (!bytes) return { ok: false, error: INVALID_TOKEN_MESSAGE };
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  const record = parsed as Record<string, unknown>;
  if (record.v !== 1) return { ok: false, error: INVALID_TOKEN_MESSAGE };
  if (!Array.isArray(record.i) || record.i.length !== 5 || record.i.some((id) => typeof id !== "string" || id.length < 2)) {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  if (new Set(record.i).size !== 5) return { ok: false, error: INVALID_TOKEN_MESSAGE };
  if (!Array.isArray(record.s) || record.s.length !== 5 || !record.s.every(isScore)) {
    return { ok: false, error: INVALID_TOKEN_MESSAGE };
  }
  if (!isTotal(record.t)) return { ok: false, error: INVALID_TOKEN_MESSAGE };
  const nonce = typeof record.n === "number" && Number.isInteger(record.n) ? record.n : 0;
  return {
    ok: true,
    payload: {
      version: 1,
      speciesIds: record.i as ChallengePayload["speciesIds"],
      roundScores: record.s as ChallengePayload["roundScores"],
      totalScore: record.t,
      handle: sanitizeHandle(record.h),
      nonce,
    },
  };
}

export function challengeSharePath(token: string): string {
  return `/play/daily?challenge=${encodeURIComponent(token)}`;
}

export function catalogHasChallengeSpecies(speciesIds: string[], catalogIds: Iterable<string>): boolean {
  const known = catalogIds instanceof Set ? catalogIds : new Set(catalogIds);
  return speciesIds.length === 5 && speciesIds.every((id) => known.has(id));
}

export function encodeRunChallenge(input: {
  speciesIds: string[];
  roundScores: number[];
  totalScore: number;
  handle?: string;
  nonce?: number;
}): string {
  return encodeChallenge(input);
}

export function versusOutcome(you: number, challenger: number): {
  kind: "win" | "tie" | "loss";
  delta: number;
  label: string;
} {
  const delta = you - challenger;
  if (delta > 0) return { kind: "win", delta, label: `YOU WIN +${delta}` };
  if (delta < 0) return { kind: "loss", delta, label: `OUTSCORED BY ${Math.abs(delta)}` };
  return { kind: "tie", delta: 0, label: "TIE GAME" };
}

export function pickRematchSpeciesIds(
  catalogIds: string[],
  previousIds: string[],
  nonce: number,
): [string, string, string, string, string] {
  const rng = mulberry32(hashString(`challenge-rematch:${nonce}:${previousIds.join(",")}`));
  const pool = catalogIds.filter((id) => !previousIds.includes(id));
  const source = pool.length >= 5 ? pool : [...catalogIds];
  const chosen: string[] = [];
  const available = [...source];
  while (chosen.length < 5 && available.length > 0) {
    const index = Math.floor(rng() * available.length);
    chosen.push(available.splice(index, 1)[0] as string);
  }
  if (chosen.length !== 5) {
    throw new Error("Not enough species to build a rematch");
  }
  return chosen as [string, string, string, string, string];
}

export function buildRematchToken(opts: {
  catalogIds: string[];
  previousSpeciesIds: string[];
  roundScores: number[];
  totalScore: number;
  handle?: string;
  nonce: number;
}): string {
  const speciesIds = pickRematchSpeciesIds(opts.catalogIds, opts.previousSpeciesIds, opts.nonce);
  return encodeChallenge({
    speciesIds,
    roundScores: opts.roundScores,
    totalScore: opts.totalScore,
    handle: opts.handle,
    nonce: opts.nonce,
  });
}
