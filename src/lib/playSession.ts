import type { GameMode, LngLat, RoundGuess } from "@/domain/types";

export const PLAY_SESSION_KEY = "biotap:v1:playSession";

export type MobilePlayPhase = "dossier" | "globe";

export type PlaySession = {
  date: string;
  mode: GameMode;
  packSlug?: string;
  specimenId?: string;
  challenge?: string;
  roundIndex: number;
  guesses: RoundGuess[];
  pending: LngLat | null;
  revealed: boolean;
  photoHint: boolean;
  deductionHints: number;
  mobilePhase: MobilePlayPhase;
  runStarted: boolean;
};

function canUseDom(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadPlaySession(): PlaySession | null {
  if (!canUseDom()) return null;
  try {
    const raw = window.localStorage.getItem(PLAY_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlaySession;
    if (!parsed || typeof parsed.date !== "string" || typeof parsed.mode !== "string") return null;
    if (!Array.isArray(parsed.guesses) || typeof parsed.roundIndex !== "number") return null;
    return {
      ...parsed,
      pending: parsed.pending ?? null,
      revealed: Boolean(parsed.revealed),
      photoHint: Boolean(parsed.photoHint),
      deductionHints: Number(parsed.deductionHints) || 0,
      mobilePhase: parsed.mobilePhase === "globe" ? "globe" : "dossier",
      runStarted: Boolean(parsed.runStarted),
    };
  } catch {
    return null;
  }
}

export function savePlaySession(session: PlaySession): void {
  if (!canUseDom()) return;
  try {
    window.localStorage.setItem(PLAY_SESSION_KEY, JSON.stringify(session));
    window.dispatchEvent(new Event("biotap-storage"));
  } catch {
    // Safari private mode and quota errors must not wipe an in-memory run.
  }
}

export function clearPlaySession(): void {
  if (!canUseDom()) return;
  try {
    window.localStorage.removeItem(PLAY_SESSION_KEY);
    window.dispatchEvent(new Event("biotap-storage"));
  } catch {
    // Ignore storage failures.
  }
}

export function sessionMatches(
  session: PlaySession | null,
  identity: {
    date: string;
    mode: GameMode;
    packSlug?: string;
    specimenId?: string;
    challenge?: string;
  },
): session is PlaySession {
  if (!session) return false;
  if (session.date !== identity.date || session.mode !== identity.mode) return false;
  if ((session.packSlug ?? "") !== (identity.packSlug ?? "")) return false;
  if ((session.specimenId ?? "") !== (identity.specimenId ?? "")) return false;
  if ((session.challenge ?? "") !== (identity.challenge ?? "")) return false;
  return true;
}
