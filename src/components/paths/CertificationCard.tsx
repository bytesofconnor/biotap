"use client";

import Link from "next/link";
import { TIER_META, type PathTier } from "@/content/learningPaths";
import { CertificationSeal } from "@/components/paths/CertificationSeals";
import { certificationCardModel } from "@/lib/certificationCard";
import type { CertificationProgress, ExamProgress } from "@/lib/paths/pathProgress";

type Props = {
  tier: PathTier;
  cert?: CertificationProgress;
  exam?: ExamProgress;
  trailPercent: number;
};

export function CertificationCard({ tier, cert, exam, trailPercent }: Props) {
  const meta = TIER_META[tier];
  const model = certificationCardModel({ tier, cert, exam, trailPercent });
  const earned = model.status === "earned";
  return (
    <Link
      href={model.href}
      data-testid={`cert-${tier}`}
      data-status={model.status}
      aria-label={`${meta.badge}: ${model.actionLabel.replace(" →", "")}`}
      className={`topo-card flex h-full min-h-[148px] cursor-pointer flex-col justify-between rounded-[20px] p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)] ${
        earned ? "border-[var(--accent-emerald)]/35" : "card-interactive"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            {model.statusLabel}
          </p>
          <h3 className="font-serif mt-1 text-lg text-[var(--ink-primary)]">{meta.badge}</h3>
        </div>
        <CertificationSeal
          tier={tier}
          earned={earned}
          className={`h-10 w-10 shrink-0 ${earned ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}
        />
      </div>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">{model.detail}</p>
      <p className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent-brass)]">
        {model.actionLabel}
      </p>
    </Link>
  );
}
