"use client";

import Link from "next/link";
import { EmblemTrail } from "@/components/paths/PathEmblems";
import type { ContinueTarget } from "@/lib/paths/pathProgress";

type Props = {
  target: ContinueTarget;
};

export function ContinueCard({ target }: Props) {
  const { href, label, pathCode, completedLessons, totalLessons, percent, attempted } = target;
  const cta = attempted ? "Resume →" : "Start →";
  const progressLabel =
    pathCode != null
      ? `${pathCode} · ${completedLessons} of ${totalLessons} lessons · ${percent}%`
      : `${percent}% complete`;

  return (
    <Link
      href={href}
      data-testid="paths-continue"
      aria-label={`${attempted ? "Resume" : "Start"} ${label}`}
      className="card-interactive topo-card flex min-h-11 cursor-pointer flex-col gap-3 rounded-[var(--radius-card)] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)]"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]">
          <EmblemTrail className="h-5 w-5" />
        </span>
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          CONTINUE
        </p>
      </div>

      <p className="font-serif text-lg leading-snug text-[var(--ink-primary)] sm:text-xl text-pretty">{label}</p>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="min-w-0 flex-1">
          <div
            className="h-1.5 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-label="Path progress"
          >
            <div className="h-full bg-[var(--accent-emerald)]" style={{ width: `${percent}%` }} />
          </div>
          <p className="tnum mt-1 text-xs text-[var(--ink-muted)]">{progressLabel}</p>
        </div>
        <span className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-4 text-sm font-medium text-[var(--accent-brass)]">
          {cta}
        </span>
      </div>
    </Link>
  );
}
