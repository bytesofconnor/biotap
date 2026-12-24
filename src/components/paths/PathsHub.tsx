"use client";

import { useMemo, useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { ContinueCard } from "@/components/paths/ContinueCard";
import { TierCards } from "@/components/paths/TierCards";
import { PathTrail } from "@/components/paths/PathTrail";
import { PracticeDrillsShelf } from "@/components/paths/PracticeDrillsShelf";
import { EmblemTrail } from "@/components/paths/PathEmblems";
import { isPathTier, TIER_META, type PathTier } from "@/content/learningPaths";
import {
  continueTarget,
  getServerPathProgress,
  loadPathProgress,
  subscribePathProgress,
  tierCompletionPercent,
} from "@/lib/paths/pathProgress";

type Props = {
  tierParam?: string;
};

export function PathsHub({ tierParam }: Props) {
  const progress = useSyncExternalStore(subscribePathProgress, loadPathProgress, getServerPathProgress);
  const tier: PathTier = isPathTier(tierParam ?? "") ? (tierParam as PathTier) : "easy";
  const continueTo = useMemo(() => continueTarget(progress), [progress]);
  const percents = useMemo(
    () => ({
      easy: tierCompletionPercent(progress, "easy"),
      medium: tierCompletionPercent(progress, "medium"),
      hard: tierCompletionPercent(progress, "hard"),
    }),
    [progress],
  );

  return (
    <AppShell>
      <div className="flex flex-col gap-[var(--space-section)] overflow-x-hidden" data-testid="paths-hub">
        <header className="topo-card rounded-[28px] px-[var(--pad-card)] py-4 sm:py-[var(--pad-card)]">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]">
              <EmblemTrail className="h-5 w-5" />
            </span>
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              LEARNING PATHS
            </p>
          </div>
          <h1
            data-testid="paths-hero-title"
            className="font-serif mt-2 text-[clamp(1.5rem,6vw,1.875rem)] font-normal leading-[1.12] tracking-[-0.02em] text-[var(--ink-primary)] text-pretty"
          >
            Field intuition, one force at a time
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-snug text-[var(--ink-secondary)]">
            Easy, Medium, and Hard trails are free. Lessons never touch your Daily streak or Practice Pack scores.
          </p>
        </header>

        {continueTo ? <ContinueCard target={continueTo} /> : null}

        <TierCards active={tier} percents={percents} />

        <div>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-serif text-[length:var(--text-lg)]">{TIER_META[tier].title} trail</h2>
            <p className="text-xs text-[var(--ink-muted)]">{percents[tier]}% complete</p>
          </div>
          <PathTrail tier={tier} progress={progress} />
        </div>

        <PracticeDrillsShelf />
      </div>
    </AppShell>
  );
}
