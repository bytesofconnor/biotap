import { rankForScore } from "@/domain/ranks";
import { scoreTone } from "@/domain/scoring";
import type { GameMode, RunResult } from "@/domain/types";
import { formatInstinctSeal } from "@/domain/whyHereQuiz";

/** Live production origin used when a share is formatted off-window. */
export const LIVE_SITE_ORIGIN = "https://biotap-zeta.vercel.app";

export type ShareTextOptions = {
  streak?: number;
  rankTitle?: string;
  origin?: string;
};

export function resolveShareOrigin(origin?: string): string {
  const raw = origin?.trim() || (typeof window !== "undefined" ? window.location.origin : "") || LIVE_SITE_ORIGIN;
  return raw.replace(/\/$/, "");
}

export function playSharePath(mode: GameMode, date?: string): string {
  if (mode === "birds") return "/birds";
  if (mode === "archive" && date) return `/play/daily?date=${date}`;
  if (mode === "daily") return "/play/daily";
  return "/play";
}

export function playShareUrl(mode: GameMode, date?: string, origin?: string): string {
  return `${resolveShareOrigin(origin)}${playSharePath(mode, date)}`;
}

/**
 * Wordle-style squares mapped to BioTap's actual round tones:
 * perfect ≥95, strong ≥70, fair ≥35, miss otherwise.
 */
export function shareSquareForPercent(percent: number): string {
  const tone = scoreTone(percent);
  if (tone === "perfect") return "🟩";
  if (tone === "strong") return "🟨";
  if (tone === "fair") return "🟧";
  return "⬛";
}

export function shareGridForPercents(percents: number[]): string {
  return percents.map(shareSquareForPercent).join("");
}

function runShareHeader(
  result: Pick<RunResult, "mode" | "puzzleNumber" | "totalScore" | "maxScore" | "guesses">,
): string {
  const score = `${result.totalScore}/${result.maxScore}`;
  const instinct = formatInstinctSeal(result.guesses);
  const instinctBit = instinct ? ` · ${instinct}` : "";
  if (result.mode === "birds") return `BioTap Birds #${result.puzzleNumber} · ${score}${instinctBit}`;
  if (result.mode === "archive") return `BioTap Archive #${result.puzzleNumber} · ${score}${instinctBit}`;
  return `BioTap #${result.puzzleNumber} · ${score}${instinctBit}`;
}

function streakRankLine(streak: number | undefined, rankTitle: string): string {
  if (typeof streak === "number" && streak > 0) return `Streak ${streak} · ${rankTitle}`;
  return rankTitle;
}

export function formatRunShareText(
  result: Pick<RunResult, "mode" | "date" | "puzzleNumber" | "totalScore" | "maxScore" | "guesses">,
  options: ShareTextOptions = {},
): string {
  const rankTitle = options.rankTitle ?? rankForScore(result.totalScore).title;
  const grid = shareGridForPercents(result.guesses.map((guess) => guess.percent));
  return [
    runShareHeader(result),
    grid,
    streakRankLine(options.streak, rankTitle),
    playShareUrl(result.mode, result.date, options.origin),
  ].join("\n");
}

export function formatProfileShareText(input: {
  displayName: string;
  rankTitle: string;
  currentStreak: number;
  longestStreak: number;
  bestDaily: string;
  speciesFound: number;
  speciesTotal: number;
  strongestRealm: string;
  origin?: string;
}): string {
  return [
    "BioTap Field Naturalist",
    input.displayName,
    `Rank: ${input.rankTitle}`,
    `Streak: ${input.currentStreak} (best ${input.longestStreak})`,
    `Best Daily: ${input.bestDaily}`,
    `Species: ${input.speciesFound} / ${input.speciesTotal}`,
    `Strongest realm: ${input.strongestRealm}`,
    playShareUrl("daily", undefined, input.origin),
  ].join("\n");
}

export async function copyTextToClipboard(text: string): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the textarea path used by older WebKit.
    }
  }
  if (typeof document === "undefined") {
    throw new Error("Clipboard unavailable");
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  area.remove();
}

export async function sharePlainText(text: string): Promise<"shared" | "copied" | "aborted"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "aborted";
    }
  }
  await copyTextToClipboard(text);
  return "copied";
}
