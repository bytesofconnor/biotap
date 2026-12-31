"use client";

import { ScoreCountUp } from "@/components/ScoreCountUp";
import type { RevealFeedback } from "@/domain/reveal-feedback";

type Props = {
  percent: number;
  points: number;
  reveal: RevealFeedback;
  hook: string;
  compact?: boolean;
  communityCopy?: string | null;
};

export function RevealOutcome({ percent, points, reveal, hook, compact = false, communityCopy = null }: Props) {
  const celebrate =
    reveal.celebration === "emerald-pulse"
      ? "reveal-emerald-pulse"
      : reveal.celebration === "gold-shimmer"
        ? "reveal-gold-shimmer"
        : "";

  return (
    <div
      data-testid="reveal-outcome"
      data-reveal-tier={reveal.tier}
      className={`reveal-outcome reveal-outcome-panel min-w-0 max-w-full ${reveal.accentClass}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          data-testid="reveal-tier-badge"
          className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[11px] font-semibold tracking-[0.06em] ${reveal.accentClass}`}
        >
          {reveal.badge}
        </span>
        <p className={`text-[13px] leading-snug text-[var(--ink-primary)] ${compact ? "" : "sm:text-sm"}`}>{reveal.verdict}</p>
      </div>
      <p className={`tnum mt-2 font-serif leading-none text-white ${compact ? "text-[22px]" : "text-4xl"} ${celebrate}`}>
        <ScoreCountUp value={percent} />
        <span className={`ml-2 tabular ${compact ? "text-[13px]" : "text-xl"} ${reveal.pointsClass}`} data-testid="reveal-points">
          +<ScoreCountUp value={points} suffix="" /> pts
        </span>
      </p>
      <p className="mt-1.5 text-[13px] text-[var(--ink-secondary)]" data-testid="reveal-distance">
        {reveal.distanceCopy}
      </p>
      <p
        className="mt-1.5 min-w-0 max-w-full break-words text-[13px] leading-snug text-[#eef3ee]"
        data-testid="reveal-hook"
      >
        {hook}
      </p>
      {communityCopy ? (
        <p className="mt-1.5 text-[12px] leading-snug text-[var(--ink-muted)]" data-testid="reveal-community-stats">
          {communityCopy}
        </p>
      ) : null}
    </div>
  );
}
