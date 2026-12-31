"use client";

import Link from "next/link";
import { TIER_META, type PathTier } from "@/content/learningPaths";
import { canAccess } from "@/lib/entitlements";
import { EmblemSeal } from "@/components/paths/PathEmblems";

type Props = {
  active: PathTier;
  percents: Record<PathTier, number>;
};

const ORDER: PathTier[] = ["easy", "medium", "hard"];

export function TierCards({ active, percents }: Props) {
  const free = canAccess("paths");
  return (
    <div className="grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Learning path tiers">
      {ORDER.map((tier) => {
        const meta = TIER_META[tier];
        const selected = active === tier;
        return (
          <Link
            key={tier}
            href={`/paths?tier=${tier}`}
            role="tab"
            aria-selected={selected}
            data-testid={`tier-card-${tier}`}
            className={`topo-card flex h-full min-h-[140px] flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] p-4 transition ${
              selected
                ? "border-[var(--border-accent)] ring-1 ring-[var(--accent-brass)]/40"
                : "card-interactive"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                  {tier.toUpperCase()}
                </p>
                <h2 className="font-serif mt-1 text-xl leading-tight text-[var(--ink-primary)]">{meta.title}</h2>
              </div>
              <EmblemSeal className="h-9 w-9 shrink-0 text-[var(--accent-emerald)]" />
            </div>
            <p className="mt-2 text-sm leading-snug text-[var(--ink-secondary)]">{meta.blurb}</p>
            <div className="mt-3">
              <div
                className="h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percents[tier]}
                aria-label={`${meta.title} progress`}
              >
                <div
                  className="h-full bg-[var(--accent-emerald)]"
                  style={{ width: `${percents[tier]}%` }}
                />
              </div>
              <p className="tnum mt-1 text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
                {percents[tier]}% · {free ? "Free" : "Free"}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
