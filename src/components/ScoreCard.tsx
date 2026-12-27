"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { NextDailyMode } from "@/components/NextDailyMode";
import { GoogleSignInCard } from "@/components/GoogleSignInCard";
import { NaturalistRankCrest } from "@/components/art/BioTapIcons";
import { artRankId } from "@/components/art/artIds";
import { getSpecies } from "@/data";
import { formatArchiveDayLabel, isCaughtUpLater, playHrefForDate } from "@/domain/archive";
import { todayIso } from "@/domain/daily";
import { nextScoreRank, rankForScore } from "@/domain/ranks";
import { DAILY_MULTIPLIERS, scoreTone } from "@/domain/scoring";
import type { RunResult } from "@/domain/types";
import { formatInstinctSeal } from "@/domain/whyHereQuiz";
import { encodeRunChallenge } from "@/lib/challenge";
import {
  defaultShareFormat,
  downloadShareCard,
  renderShareCardPng,
  type ShareCardFormat,
} from "@/lib/shareCard";
import { CHALLENGE_COPIED_TOAST, shareChallengeLink } from "@/lib/shareChallenge";
import { copyTextToClipboard, formatRunShareText, sharePlainText } from "@/lib/shareText";
import { fetchSpeciesStats, revealCopyForStats } from "@/lib/convexSpeciesStats";
import { loadStats } from "@/lib/storage";

type Props = {
  result: RunResult;
  onInspect: (index: number) => void;
  onToast: (message: string) => void;
  onClose: () => void;
  practiceReplay?: boolean;
};

export function ScoreCard({ result, onInspect, onToast, onClose, practiceReplay = false }: Props) {
  const stats = loadStats();
  const streak = stats.streak.current;
  const rank = rankForScore(result.totalScore);
  const upcoming = nextScoreRank(result.totalScore);
  const instinctSeal = formatInstinctSeal(result.guesses);
  const [communityCopy, setCommunityCopy] = useState<string | null>(null);
  const [viewportWidth, setViewportWidth] = useState(1024);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const { showToast } = useFieldToast();
  const format: ShareCardFormat = defaultShareFormat(viewportWidth);

  const summary = useMemo(
    () => ({
      puzzleNumber: result.puzzleNumber,
      score: result.totalScore,
      maxScore: result.maxScore,
      streak,
      rankTitle: rank.title,
      roundPercents: result.guesses.map((guess) => guess.percent),
    }),
    [rank.title, result, streak],
  );

  const shareText = useMemo(
    () =>
      formatRunShareText(result, {
        streak,
        rankTitle: rank.title,
        origin: typeof window === "undefined" ? undefined : window.location.origin,
      }),
    [rank.title, result, streak],
  );

  useEffect(() => {
    const sync = () => setViewportWidth(window.innerWidth);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const speciesIds = result.guesses.map((guess) => guess.speciesId);
    void fetchSpeciesStats(speciesIds).then((rows) => {
      if (cancelled) return;
      const ready = rows.filter((row) => row.ready);
      if (ready.length === 0) {
        setCommunityCopy(null);
        return;
      }
      const avgMiss = Math.round(
        ready.reduce((sum, row) => sum + (row.avgDistanceKm ?? 0), 0) / ready.length,
      );
      const instinctRows = ready.filter((row) => row.instinctRate != null);
      const instinctRate =
        instinctRows.length > 0
          ? Math.round(instinctRows.reduce((sum, row) => sum + (row.instinctRate ?? 0), 0) / instinctRows.length)
          : null;
      setCommunityCopy(
        revealCopyForStats({
          speciesId: "daily",
          timesGuessed: Math.min(...ready.map((row) => row.timesGuessed)),
          avgDistanceKm: avgMiss,
          exactRate: Math.round(ready.reduce((sum, row) => sum + (row.exactRate ?? 0), 0) / ready.length),
          instinctRate,
          ready: true,
        }),
      );
    });
    return () => {
      cancelled = true;
    };
  }, [result.guesses]);

  useEffect(() => {
    let cancelled = false;
    void renderShareCardPng(summary, format)
      .then((blob) => {
        if (!cancelled) setPngBlob(blob);
      })
      .catch(() => {
        if (!cancelled) setPngBlob(null);
      });
    return () => {
      cancelled = true;
    };
  }, [format, summary]);

  const toast = (message: string) => {
    onToast(message);
    window.setTimeout(() => onToast(""), 1800);
  };

  const markCopied = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const copyScore = async () => {
    await copyTextToClipboard(shareText);
    markCopied();
    toast("Copied!");
    showToast({ message: "Results copied", tone: "copy" });
  };

  const shareResult = async () => {
    const outcome = await sharePlainText(shareText);
    if (outcome === "aborted") return;
    if (outcome === "shared") {
      toast("Shared");
      showToast({ message: "Results shared", tone: "success" });
      return;
    }
    markCopied();
    toast("Copied!");
    showToast({ message: "Results copied", tone: "copy" });
  };

  const challengeFriend = async () => {
    const token = encodeRunChallenge({
      speciesIds: result.guesses.map((guess) => guess.speciesId),
      roundScores: result.guesses.map((guess) => guess.percent),
      totalScore: result.totalScore,
    });
    const outcome = await shareChallengeLink(token);
    if (outcome === "copied") {
      toast(CHALLENGE_COPIED_TOAST);
      showToast({ message: "Challenge link copied", tone: "copy" });
    }
    if (outcome === "shared") {
      toast("Challenge shared");
      showToast({ message: "Challenge shared", tone: "success" });
    }
  };

  const savePng = () => {
    if (!pngBlob) {
      toast("Score card still rendering");
      return;
    }
    downloadShareCard(pngBlob);
    toast("Saved score card PNG");
    showToast({ message: "Score card saved", tone: "success" });
  };

  return (
    <AccessibleDialog
      open
      onClose={onClose}
      labelledBy="daily-score-title"
      className="topo-card relative z-10 flex max-h-[min(100dvh-1.5rem,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem))] w-full max-w-xl flex-col overflow-hidden rounded-[28px]"
    >
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5">
        <div>
        <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">
          {practiceReplay
            ? "PRACTICE REPLAY"
            : result.mode === "archive"
              ? `ARCHIVE · ${formatArchiveDayLabel(result.date).toUpperCase()} · #${result.puzzleNumber}`
              : "DAILY SCORE CARD"}
        </p>
        <h2 id="daily-score-title" className="font-serif tnum mt-1 text-5xl text-white">
          {result.totalScore}
          <span className="text-2xl text-[var(--ink-muted)]"> / {result.maxScore}</span>
        </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Daily Score Card"
          data-testid="daily-score-close"
          className="btn-icon h-11 w-11 shrink-0 self-start rounded-full text-lg"
        >
          ×
        </button>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Daily score details"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5"
        >
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-[#e6a84c] px-3 py-1 text-sm font-semibold text-[#102016]">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#102016]">
              <NaturalistRankCrest rankId={artRankId(rank.id)} size={20} />
            </span>
            {rank.title}
          </span>
          {practiceReplay ? (
            <span className="text-sm text-[#c5d2cb]">Practice replay · saved score unchanged</span>
          ) : isCaughtUpLater(result) ? (
            <span className="rounded-full bg-[var(--accent-brass-tint)] px-2.5 py-1 text-sm text-[var(--accent-brass)]">
              Caught up later
            </span>
          ) : (
            <span className="text-sm text-[#c5d2cb]">Streak {streak}</span>
          )}
        </div>
        {instinctSeal ? (
          <p
            className="mt-2 inline-flex min-h-9 items-center rounded-full border border-[#4ad691]/40 bg-[#4ad691]/12 px-3 text-sm font-semibold text-[#4ad691]"
            data-testid="instinct-seal"
          >
            {instinctSeal}
          </p>
        ) : null}
        {communityCopy ? (
          <p className="mt-2 text-sm text-[var(--ink-secondary)]" data-testid="scorecard-community-stats">
            {communityCopy}
          </p>
        ) : null}
        <p className="mt-2 text-sm leading-relaxed text-[#d5e0da]">{rank.tip}</p>
        {upcoming && (
          <p className="mt-1 text-xs tracking-[0.08em] text-[#9aaba3]">
            Next rank: {upcoming.title} at {upcoming.minScore}
          </p>
        )}
        <div className="mt-4 space-y-2">
          {result.guesses.map((guess, index) => {
            const species = getSpecies(guess.speciesId);
            const tone = scoreTone(guess.percent);
            const color =
              tone === "perfect"
                ? "bg-[#4ad691]"
                : tone === "strong"
                  ? "bg-[#e6a84c]"
                  : tone === "fair"
                    ? "bg-[#c47a3a]"
                    : "bg-white/20";
            return (
              <button
                key={guess.speciesId}
                type="button"
                onClick={() => onInspect(index)}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-black/20 px-3 py-2 text-left"
              >
                <span className="w-16 shrink-0 text-[11px] tracking-[0.08em] text-[#c5d2cb]">
                  R{index + 1} · ×{DAILY_MULTIPLIERS[index] ?? 1}
                </span>
                <span
                  className="h-2 flex-1 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={guess.percent}
                  aria-label={`Round ${index + 1} accuracy: ${guess.percent} percent`}
                >
                  <span className={`block h-full ${color}`} style={{ width: `${guess.percent}%` }} />
                </span>
                <span className="tnum w-10 text-right text-sm text-white">{guess.percent}</span>
                <span className="hidden min-w-0 max-w-[7.5rem] text-[length:var(--text-xs)] leading-snug text-[var(--ink-muted)] sm:inline md:max-w-[10rem]">
                  <span className="play-species-pill-name">{species.commonName}</span>
                </span>
              </button>
            );
          })}
        </div>
        <figure
          className="mt-4 rounded-2xl border border-white/10 bg-black/25 px-3 py-3"
          data-testid="share-text-preview"
        >
          <figcaption className="text-[11px] tracking-[0.08em] text-[#9aaba3]">SHARE TEXT</figcaption>
          <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#f4efe4]">
            {shareText}
          </pre>
        </figure>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            onClick={() => void shareResult()}
            aria-label="Share score"
            data-testid="share-score"
          >
            Share
          </button>
          <FieldActionButton
            variant="ghost"
            className="border-[#e6a84c]/50 text-[#e6a84c]"
            idleLabel="Copy score"
            pendingLabel="Copying…"
            successLabel="Copied!"
            aria-label={copied ? "Copied!" : "Copy score"}
            aria-live="polite"
            data-testid="copy-score"
            onAction={copyScore}
          />
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#e6a84c]/50 px-4 py-2 text-sm text-[#e6a84c]"
            onClick={() => void challengeFriend()}
          >
            Challenge a Friend
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 px-4 py-2 text-sm"
            onClick={savePng}
            aria-label="Save image"
            data-testid="save-score-image"
          >
            Save image
          </button>
          {(result.mode === "daily" || result.mode === "archive") && !practiceReplay && (
            <Link
              href={playHrefForDate(result.date, todayIso(), true)}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 px-4 py-2 text-sm"
            >
              Replay (practice)
            </Link>
          )}
          <Link href="/play?mode=birds" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm">
            Play Birds Mode
          </Link>
        </div>
        {(result.mode === "daily" || result.mode === "archive") && !practiceReplay ? (
          <NextDailyMode
            href="/connections"
            title="BioConnections"
            detail="Sort sixteen species into four nature groups while today’s grid is live."
          />
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/atlas" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm">
            Explore Field Atlas
          </Link>
        </div>
        <div className="mt-4">
          <GoogleSignInCard compact />
        </div>
        </div>
    </AccessibleDialog>
  );
}
