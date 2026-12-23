"use client";

import { revealTakeaway } from "@/domain/reveal-copy";

type Props = {
  whyHere: string;
  distanceLabel: string;
  percent: number;
};

export function WhyHerePanel({ whyHere, distanceLabel, percent }: Props) {
  return (
    <div data-testid="path-why-here" className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          WHY HERE
        </p>
        <p className="tnum text-sm text-[var(--accent-emerald)]">{percent}%</p>
      </div>
      <p className="mt-1 text-[length:var(--text-xs)] text-[var(--ink-muted)]">{distanceLabel}</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">{revealTakeaway(whyHere)}</p>
    </div>
  );
}
