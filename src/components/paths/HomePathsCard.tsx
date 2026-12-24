"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { EmblemTrail } from "@/components/paths/PathEmblems";
import {
  continueTarget,
  getServerPathProgress,
  loadPathProgress,
  subscribePathProgress,
  tierCompletionPercent,
} from "@/lib/paths/pathProgress";

export function HomePathsCard() {
  const progress = useSyncExternalStore(subscribePathProgress, loadPathProgress, getServerPathProgress);
  const target = continueTarget(progress);
  const easy = tierCompletionPercent(progress, "easy");

  return (
    <section data-testid="home-paths-card" aria-labelledby="home-paths-heading">
      <Link
        href={target?.href ?? "/paths"}
        className="card-interactive topo-card flex min-h-[148px] cursor-pointer flex-col justify-between rounded-[24px] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)]"
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]">
              <EmblemTrail className="h-5 w-5" />
            </span>
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              LEARNING PATHS
            </p>
          </div>
          <h2
            id="home-paths-heading"
            data-testid="home-paths-heading"
            className="font-serif mt-2 text-[clamp(1.25rem,5.4vw,1.5rem)] leading-tight tracking-[-0.02em] text-[var(--ink-primary)] text-nowrap"
          >
            Easy · Medium · Hard
          </h2>
          <p className="mt-1 text-sm leading-snug text-[var(--ink-secondary)]">
            {target?.label ?? "Guided trails that never touch your Daily streak."}
          </p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]">
            <div className="h-full bg-[var(--accent-emerald)]" style={{ width: `${easy}%` }} />
          </div>
          <p className="shrink-0 text-sm text-[var(--accent-brass)]">Open Paths →</p>
        </div>
      </Link>
    </section>
  );
}
