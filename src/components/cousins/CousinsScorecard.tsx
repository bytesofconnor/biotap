"use client";

import { useEffect, useState } from "react";
import { NextDailyMode } from "@/components/NextDailyMode";
import { ShareArtifactSheet } from "@/components/ShareArtifactSheet";
import {
  cousinsShareEmojiRow,
  formatCousinsShareText,
  type CousinsGuess,
  type CousinsPair,
} from "@/domain/cousinsOrTwins";
import { todayIso } from "@/domain/daily";
import { fetchModeDailyStanding } from "@/lib/convexModeRuns";
import { cousinsResultShareCardPath } from "@/lib/shareCardParams";
import { copyTextToClipboard } from "@/lib/shareText";

type Props = {
  puzzleNumber: number;
  score: number;
  guesses: CousinsGuess[];
  pairs: CousinsPair[];
  practice?: boolean;
  onPractice: () => void;
};

export function CousinsScorecard({ puzzleNumber, score, guesses, pairs, practice = false, onPractice }: Props) {
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [percentileCopy, setPercentileCopy] = useState<string | null>(null);

  useEffect(() => {
    if (practice) return;
    let cancelled = false;
    void fetchModeDailyStanding("cousins", todayIso(), score).then((standing) => {
      if (cancelled) return;
      setPercentileCopy(standing.betterThanCopy);
    });
    return () => {
      cancelled = true;
    };
  }, [practice, score]);
  const shareText = formatCousinsShareText({
    puzzleNumber,
    score,
    maxScore: guesses.length,
    guesses,
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });
  const shareImageUrl = cousinsResultShareCardPath({
    puzzleNumber,
    score,
    maxScore: guesses.length,
    hits: guesses.map((guess) => guess.correct),
    origin: typeof window === "undefined" ? undefined : window.location.origin,
  });

  const share = () => {
    setShareOpen(true);
  };

  const copy = async () => {
    await copyTextToClipboard(shareText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section
      data-testid="cousins-scorecard"
      className="topo-card overflow-hidden rounded-[var(--radius-card)] p-[var(--pad-card)]"
      aria-live="polite"
    >
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
        {practice ? "PRACTICE FACE-OFF" : "DAILY 5 FACE-OFF"}
      </p>
      <h2 className="font-serif mt-1 text-[length:var(--text-2xl)] text-[var(--ink-primary)]">
        {score}/{guesses.length} field calls
      </h2>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        {score === guesses.length
          ? "Perfect eye. You read close family and separately evolved lookalikes cleanly."
          : "Every miss still leaves a field story. Spin another set when you are ready."}
      </p>
      {!practice && percentileCopy ? (
        <p
          data-testid="cousins-community-percentile"
          className="mt-2 inline-flex min-h-9 items-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-semibold text-[var(--accent-brass)]"
        >
          {percentileCopy}
        </p>
      ) : null}
      <ol className="mt-4 grid gap-2">
        {guesses.map((guess, index) => {
          const pair = pairs.find((row) => row.id === guess.pairId);
          return (
            <li
              key={`${guess.pairId}-${index}`}
              className="flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-2"
            >
              <span className="min-w-0 flex-1 text-sm text-[var(--ink-primary)]">
                <span className="block">Matchup {index + 1}</span>
                <span className="block break-words text-xs leading-snug text-[var(--ink-muted)]">
                  {pair ? `${pair.answer === "twins" ? "Lookalikes" : "Relatives"} · ${pair.divergenceNote}` : "Face-off"}
                </span>
              </span>
              <span className={guess.correct ? "shrink-0 text-[var(--accent-emerald)]" : "shrink-0 text-[var(--ink-muted)]"}>
                {guess.correct ? "Nailed it" : `Miss · ${pair?.answer === "twins" ? "Lookalikes" : "Relatives"}`}
              </span>
            </li>
          );
        })}
      </ol>
      <div data-testid="cousins-share-grid" className="mt-4 flex items-center gap-1.5" role="img" aria-label="Spoiler-free round results">
        {guesses.map((guess, index) => (
          <span
            key={`${guess.pairId}-share-${index}`}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-sm ${
              guess.correct ? "bg-[var(--accent-emerald)]/20" : "bg-white/8"
            }`}
            aria-hidden="true"
          >
            {guess.correct ? "🟩" : "⬛"}
          </span>
        ))}
        <span className="sr-only">{cousinsShareEmojiRow(guesses)}</span>
      </div>
      <figure className="mt-4 rounded-2xl border border-white/10 bg-black/25 px-3 py-3" data-testid="cousins-share-preview">
        <figcaption className="text-[11px] tracking-[0.08em] text-[#9aaba3]">SHARE TEXT</figcaption>
        <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[#f4efe4]">{shareText}</pre>
      </figure>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="cousins-share"
          aria-label="Share Relatives or Lookalikes score"
          className="inline-flex min-h-12 cursor-pointer items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
          onClick={share}
        >
          Share
        </button>
        <button
          type="button"
          data-testid="cousins-copy"
          aria-label={copied ? "Copied!" : "Copy score"}
          className="inline-flex min-h-12 cursor-pointer items-center rounded-full border border-[#e6a84c]/50 px-4 py-2 text-sm text-[#e6a84c]"
          onClick={() => void copy()}
        >
          {copied ? "Copied!" : "Copy score"}
        </button>
        <button
          type="button"
          data-testid="cousins-practice"
          aria-label="Practice replay"
          className="inline-flex min-h-12 cursor-pointer items-center rounded-full border border-white/15 px-4 py-2 text-sm"
          onClick={onPractice}
        >
          Practice replay
        </button>
      </div>
      {!practice ? (
        <NextDailyMode
          href="/transect"
          title="Vertical Transect"
          detail="Place five species on Earth’s slice, from deep ocean to high peaks."
        />
      ) : null}
      <ShareArtifactSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        imageUrl={shareImageUrl}
        filename={`wallacea-cousins-${puzzleNumber}.png`}
        shareTitle={`Wallacea Relatives or Lookalikes #${puzzleNumber}`}
        shareText={shareText}
        heading="Share Relatives dispatch"
      />
    </section>
  );
}
