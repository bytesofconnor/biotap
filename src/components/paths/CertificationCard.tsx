"use client";

import { TIER_META, type PathTier } from "@/content/learningPaths";
import type { CertificationProgress } from "@/lib/paths/pathProgress";
import { EmblemSeal } from "@/components/paths/PathEmblems";

type Props = {
  tier: PathTier;
  cert?: CertificationProgress;
};

export function CertificationCard({ tier, cert }: Props) {
  const meta = TIER_META[tier];
  const earned = Boolean(cert);
  return (
    <article
      data-testid={`cert-${tier}`}
      className={`topo-card flex h-full min-h-[132px] flex-col justify-between rounded-[20px] p-4 ${
        earned ? "border-[var(--accent-emerald)]/35" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            {earned ? "CERTIFIED" : "SEAL"}
          </p>
          <h3 className="font-serif mt-1 text-lg text-[var(--ink-primary)]">{meta.badge}</h3>
        </div>
        <EmblemSeal
          className={`h-9 w-9 ${earned ? "text-[var(--accent-emerald)]" : "text-[var(--ink-muted)]"}`}
        />
      </div>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        {earned
          ? `Earned at ${cert!.percent}% · ${new Date(cert!.earnedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
          : `Pass the ${meta.title} Field Exam to earn this seal.`}
      </p>
    </article>
  );
}
