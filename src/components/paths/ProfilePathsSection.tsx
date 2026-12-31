"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CertificationCard } from "@/components/paths/CertificationCard";
import { TIER_META, type PathTier } from "@/content/learningPaths";
import {
  getServerPathProgress,
  loadPathProgress,
  subscribePathProgress,
  tierCompletionPercent,
} from "@/lib/paths/pathProgress";

const TIERS: PathTier[] = ["easy", "medium", "hard"];

export function ProfilePathsSection() {
  const progress = useSyncExternalStore(subscribePathProgress, loadPathProgress, getServerPathProgress);

  return (
    <section data-testid="profile-paths" aria-labelledby="profile-paths-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="profile-paths-heading" className="font-serif text-[length:var(--text-lg)]">
          Learning Paths
        </h2>
        <Link href="/paths" className="inline-flex min-h-11 items-center text-sm text-[var(--accent-brass)]">
          Open Paths →
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {TIERS.map((tier) => {
          const pct = tierCompletionPercent(progress, tier);
          return (
            <div key={tier} className="topo-card flex h-full flex-col rounded-[var(--radius-lg)] p-4">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                {tier.toUpperCase()} TRAIL
              </p>
              <p className="tnum mt-2 text-2xl text-[var(--accent-emerald)]">{pct}%</p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                aria-label={`${TIER_META[tier].title} progress`}
              >
                <div className="h-full bg-[var(--accent-emerald)]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="font-serif text-base text-[var(--ink-primary)]">Field Certifications</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {TIERS.map((tier) => (
            <CertificationCard
              key={tier}
              tier={tier}
              cert={progress.certifications[tier]}
              exam={progress.exams[tier]}
              trailPercent={tierCompletionPercent(progress, tier)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
