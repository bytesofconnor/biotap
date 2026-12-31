"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { NaturalistRankCrest } from "@/components/art/BioTapIcons";
import { artRankId } from "@/components/art/artIds";
import { getSpecies } from "@/data";
import { rankForScore } from "@/domain/ranks";
import type { RunResult } from "@/domain/types";
import { versusOutcome, type ChallengePayload } from "@/lib/challenge";

type Props = {
  result: RunResult;
  challenge: ChallengePayload;
  onInspect: (index: number) => void;
  onRematch: () => void;
  onClose: () => void;
};

export function VersusScoreCard({ result, challenge, onInspect, onRematch, onClose }: Props) {
  const outcome = versusOutcome(result.totalScore, challenge.totalScore);
  const rank = rankForScore(result.totalScore);

  return (
    <AccessibleDialog
      open
      onClose={onClose}
      labelledBy="versus-score-title"
      className="topo-card relative z-10 flex max-h-[min(100dvh-1.5rem,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem))] w-full max-w-xl flex-col overflow-hidden rounded-[var(--radius-card)]"
    >
      <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5">
        <div>
          <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">VERSUS SCORE CARD</p>
          <h2 id="versus-score-title" className="font-serif tnum mt-1 text-4xl text-white md:text-5xl">
            {result.totalScore}
            <span className="text-2xl text-[var(--ink-muted)]"> vs {challenge.totalScore}</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Versus Score Card"
          className="btn-icon h-11 w-11 shrink-0 self-start rounded-full text-lg"
          data-testid="versus-score-close"
        >
          ×
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
      <p
        className={`mt-3 inline-flex min-h-9 items-center rounded-full px-3 py-1 text-sm font-semibold ${
          outcome.kind === "win"
            ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]"
            : outcome.kind === "tie"
              ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]"
              : "bg-[#c47a3a] text-[#1a1408]"
        }`}
      >
        {outcome.label}
      </p>
      <p className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-full bg-[#e6a84c] px-3 py-1 text-sm font-semibold text-[#102016]">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#102016]">
          <NaturalistRankCrest rankId={artRankId(rank.id)} size={20} />
        </span>
        {rank.title}
      </p>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        Head-to-head with {challenge.handle}. Challenge rounds never affect your Daily 5 streak.
      </p>
      <div className="mt-4 space-y-3">
        {result.guesses.map((guess, index) => {
          const species = getSpecies(guess.speciesId);
          const theirs = challenge.roundScores[index] ?? 0;
          return (
            <button
              key={guess.speciesId}
              type="button"
              onClick={() => onInspect(index)}
              className="w-full rounded-xl bg-black/20 px-3 py-2 text-left"
            >
              <div className="flex items-center justify-between gap-3 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)]">
                <span>
                  R{index + 1} · {species.commonName}
                </span>
                <span className="tnum text-white">
                  {guess.percent} / {theirs}
                </span>
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-emerald)]">
                    YOU
                  </span>
                  <span
                    className="h-2 flex-1 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={guess.percent}
                    aria-label={`Your round ${index + 1} score: ${guess.percent}`}
                  >
                    <span className="block h-full bg-[var(--accent-emerald)]" style={{ width: `${guess.percent}%` }} />
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                    THEM
                  </span>
                  <span
                    className="h-2 flex-1 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={theirs}
                    aria-label={`Opponent round ${index + 1} score: ${theirs}`}
                  >
                    <span className="block h-full bg-[var(--accent-brass)]" style={{ width: `${theirs}%` }} />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm" onClick={onRematch}>
          Send Rematch
        </button>
        <button type="button" className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm" onClick={onClose}>
          Close
        </button>
        <Link href="/" className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
          Home
        </Link>
      </div>
      </div>
    </AccessibleDialog>
  );
}
