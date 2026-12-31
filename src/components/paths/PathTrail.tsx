"use client";

import Link from "next/link";
import { PATHS_BY_TIER, TIER_META, type PathTier } from "@/content/learningPaths";
import type { PathProgressStore } from "@/lib/paths/pathProgress";
import { pathCompletionPercent, pathLessonCounts, unitKey } from "@/lib/paths/pathProgress";
import { PathEmblem, EmblemSeal } from "@/components/paths/PathEmblems";

type Props = {
  tier: PathTier;
  progress: PathProgressStore;
};

export function PathTrail({ tier, progress }: Props) {
  const paths = PATHS_BY_TIER[tier];
  const exam = TIER_META[tier];
  const examPassed = Boolean(progress.exams[tier]?.passed || progress.certifications[tier]);

  return (
    <section aria-label={`${exam.title} trail`} className="mt-2">
      <ol className="flex flex-col gap-3">
        {paths.map((path, index) => {
          const counts = pathLessonCounts(progress, path.slug);
          const pct = pathCompletionPercent(progress, path.slug);
          const checkDone = progress.units[unitKey(path.slug, "check")]?.status === "complete";
          const positionLabel = checkDone
            ? "Field Check done"
            : `Path ${index + 1} of ${paths.length}`;
          const metaLabel = `${counts.completedLessons} of ${counts.totalLessons} · ${positionLabel}`;

          return (
            <li key={path.slug}>
              <Link
                href={`/paths/${path.slug}`}
                data-testid={`path-node-${path.slug}`}
                aria-label={`Open ${path.title}`}
                className="card-interactive topo-card flex min-h-11 cursor-pointer flex-col gap-3 rounded-[var(--radius-lg)] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)] sm:flex-row sm:items-start sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="tnum flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] text-xs text-[var(--ink-muted)]">
                        {path.code}
                      </span>
                      <PathEmblem slug={path.slug} className="h-7 w-7 shrink-0 text-[var(--accent-brass)]" />
                      <p className="tnum min-w-0 text-xs text-[var(--ink-muted)]">{metaLabel}</p>
                    </div>
                    <span className="shrink-0 text-sm text-[var(--accent-brass)] sm:hidden">Open →</span>
                  </div>

                  <div className="min-w-0">
                    <h3
                      data-testid={`path-title-${path.slug}`}
                      className="font-serif text-lg leading-snug text-[var(--ink-primary)] text-pretty"
                    >
                      {path.title}
                    </h3>
                    <p
                      data-testid={`path-outcome-${path.slug}`}
                      className="mt-1 text-sm leading-snug text-[var(--ink-secondary)] text-pretty"
                    >
                      {path.outcome}
                    </p>
                  </div>

                  <div
                    className="h-1.5 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    aria-label={`${path.title} progress`}
                  >
                    <div className="h-full bg-[var(--accent-emerald)]" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <span className="hidden shrink-0 self-center text-sm text-[var(--accent-brass)] sm:inline">
                  Open →
                </span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href={exam.examHref}
            data-testid={`exam-seal-${tier}`}
            aria-label={examPassed ? `Review ${exam.badge} exam` : `Take ${exam.badge} exam`}
            className={`topo-card flex min-h-11 cursor-pointer flex-col gap-2 rounded-[var(--radius-lg)] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)] ${
              examPassed ? "border-[var(--accent-emerald)]/40" : "card-interactive"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <EmblemSeal
                  className={`h-9 w-9 shrink-0 ${examPassed ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}
                />
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                  FIELD EXAM
                </p>
              </div>
              <span className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-medium text-[var(--accent-brass)]">
                {examPassed ? "Review →" : "Take exam →"}
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg leading-snug text-[var(--ink-primary)]">{exam.badge}</h3>
              <p className="mt-0.5 text-sm leading-snug text-[var(--ink-secondary)] text-pretty">
                {examPassed ? "Certified" : "Unlimited retries · calm pass bars"}
              </p>
            </div>
          </Link>
        </li>
      </ol>
    </section>
  );
}
