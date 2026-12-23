"use client";

import Link from "next/link";
import { PATHS_BY_TIER, TIER_META, type PathTier } from "@/content/learningPaths";
import type { PathProgressStore } from "@/lib/paths/pathProgress";
import { pathCompletionPercent, unitKey } from "@/lib/paths/pathProgress";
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
          const pct = pathCompletionPercent(progress, path.slug);
          const checkDone = progress.units[unitKey(path.slug, "check")]?.status === "complete";
          return (
            <li key={path.slug}>
              <Link
                href={`/paths/${path.slug}`}
                data-testid={`path-node-${path.slug}`}
                className="card-interactive topo-card flex min-h-11 items-center gap-3 rounded-[20px] p-4"
              >
                <span className="tnum flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] text-sm text-[var(--ink-muted)]">
                  {path.code}
                </span>
                <PathEmblem slug={path.slug} className="h-9 w-9 shrink-0 text-[var(--accent-brass)]" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif truncate text-lg text-[var(--ink-primary)]">{path.title}</h3>
                  <p className="mt-0.5 truncate text-sm text-[var(--ink-secondary)]">{path.outcome}</p>
                  <p className="tnum mt-1 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
                    {pct}% · {checkDone ? "Field Check done" : `Path ${index + 1} of ${paths.length}`}
                  </p>
                </div>
                <span className="shrink-0 text-sm text-[var(--accent-brass)]">Open →</span>
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href={exam.examHref}
            data-testid={`exam-seal-${tier}`}
            className={`topo-card flex min-h-11 items-center gap-3 rounded-[20px] p-4 ${
              examPassed ? "border-[var(--accent-emerald)]/40" : "card-interactive"
            }`}
          >
            <EmblemSeal
              className={`h-10 w-10 shrink-0 ${examPassed ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                FIELD EXAM
              </p>
              <h3 className="font-serif text-lg text-[var(--ink-primary)]">{exam.badge}</h3>
              <p className="text-sm text-[var(--ink-secondary)]">
                {examPassed ? "Certified" : "Unlimited retries · calm pass bars"}
              </p>
            </div>
            <span className="shrink-0 text-sm text-[var(--accent-brass)]">
              {examPassed ? "Review →" : "Take exam →"}
            </span>
          </Link>
        </li>
      </ol>
    </section>
  );
}
