import { rankForScore } from "@/domain/ranks";
import { scoreTone } from "@/domain/scoring";
import type { GameMode, RunResult } from "@/domain/types";
import { instinctSealFromGuesses } from "@/domain/whyHereQuiz";
import { formatShareKm, shareDotForDistance } from "@/lib/shareDistance";
import { LIVE_SITE_ORIGIN, resolvePublicSiteOrigin } from "@/lib/siteUrl";

export { LIVE_SITE_ORIGIN };

export type ShareTextOptions = {
  streak?: number;
  rankTitle?: string;
  origin?: string;
};

export function resolveShareOrigin(origin?: string): string {
  const raw = origin?.trim() || (typeof window !== "undefined" ? window.location.origin : "") || LIVE_SITE_ORIGIN;
  return resolvePublicSiteOrigin(raw);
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
 * Wordle-style squares mapped to Wallacea's actual round tones:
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

function runShareModeLabel(mode: GameMode): string {
  if (mode === "birds") return "BIRDS";
  if (mode === "archive") return "ARCHIVE";
  return "DAILY";
}

function formatScorePair(score: number, maxScore: number): string {
  return `${score.toLocaleString("en-US")} / ${maxScore.toLocaleString("en-US")}`;
}

function instinctCaption(guesses: RunResult["guesses"]): string | null {
  const seal = instinctSealFromGuesses(guesses);
  if (!seal.played) return null;
  return `Instinct ${seal.correct}/${seal.total}`;
}

function distanceTelemetryRows(guesses: RunResult["guesses"]): string[] {
  const bits = guesses.map((guess) => {
    const km = Number.isFinite(guess.distanceKm) ? guess.distanceKm : 0;
    return `${shareDotForDistance(km, guess.insideRange)} ${formatShareKm(km)}`;
  });
  if (bits.length <= 3) return [bits.join("  ")];
  return [bits.slice(0, 3).join("  "), bits.slice(3).join("  ")];
}

function streakRankLine(streak: number | undefined, rankTitle: string): string {
  if (typeof streak === "number" && streak > 0) {
    return `${rankTitle} · ${streak}-day streak`;
  }
  return rankTitle;
}

export function formatRunShareText(
  result: Pick<RunResult, "mode" | "date" | "puzzleNumber" | "totalScore" | "maxScore" | "guesses">,
  options: ShareTextOptions = {},
): string {
  const rankTitle = options.rankTitle ?? rankForScore(result.totalScore).title;
  const instinct = instinctCaption(result.guesses);
  const scoreLine = instinct
    ? `${formatScorePair(result.totalScore, result.maxScore)} · ${instinct}`
    : formatScorePair(result.totalScore, result.maxScore);
  return [
    `WALLACEA · ${runShareModeLabel(result.mode)} #${result.puzzleNumber}`,
    scoreLine,
    ...distanceTelemetryRows(result.guesses),
    streakRankLine(options.streak, rankTitle),
    "Can you read the planet better?",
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
    "WALLACEA · FIELD DOSSIER",
    input.displayName,
    `Rank: ${input.rankTitle}`,
    `Streak: ${input.currentStreak} (best ${input.longestStreak})`,
    `Best Daily: ${input.bestDaily}`,
    `Species: ${input.speciesFound} / ${input.speciesTotal}`,
    `Strongest realm: ${input.strongestRealm}`,
    `${resolveShareOrigin(input.origin)}/play`,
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
