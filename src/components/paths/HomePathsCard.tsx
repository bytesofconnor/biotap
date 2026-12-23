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
        className="card-interactive topo-card flex min-h-[148px] flex-col justify-between rounded-[24px] p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              LEARNING PATHS
            </p>
            <h2 id="home-paths-heading" className="font-serif mt-1 text-2xl text-[var(--ink-primary)]">
              Easy · Medium · Hard
            </h2>
            <p className="mt-1 line-clamp-2 text-sm leading-snug text-[var(--ink-secondary)]">
              {target?.label ?? "Guided trails that never touch your Daily streak."}
            </p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]">
            <EmblemTrail className="h-8 w-8" />
          </span>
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
