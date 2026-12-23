"use client";

type Props = {
  whyHere: string;
  distanceLabel: string;
  percent: number;
};

/** Keep catalog prose intact — up to two full sentences, no mid-word ellipsis. */
function pathWhyHereCopy(whyHere: string): string {
  const sentences = whyHere
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  if (sentences.length === 0) return whyHere.trim();
  return sentences.slice(0, 2).join(" ");
}

export function WhyHerePanel({ whyHere, distanceLabel, percent }: Props) {
  return (
    <div data-testid="path-why-here" className="mt-3 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          WHY HERE
        </p>
        <p className="tnum text-sm text-[var(--accent-emerald)]">{percent}%</p>
      </div>
      <p className="mt-1 text-[length:var(--text-xs)] text-[var(--ink-muted)]">{distanceLabel}</p>
      <p className="mt-2 text-pretty break-words text-sm leading-relaxed text-[var(--ink-primary)]">
        {pathWhyHereCopy(whyHere)}
      </p>
    </div>
  );
}
