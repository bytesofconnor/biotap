"use client";

import type { FieldRule } from "@/content/learningPaths";

type Props = {
  rules: FieldRule[];
  title: string;
  onContinue: () => void;
  onSkip: () => void;
};

export function FieldRuleCard({ rules, title, onContinue, onSkip }: Props) {
  return (
    <div
      data-testid="path-field-rule"
      className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)]"
      role="dialog"
      aria-labelledby="path-field-rule-title"
    >
      <div>
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          FIELD RULE
        </p>
        <h2 id="path-field-rule-title" className="font-serif mt-1 text-2xl text-[var(--ink-primary)]">
          {title}
        </h2>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">No points lost for lesson cards.</p>
      </div>
      <ul className="flex flex-col gap-4">
        {rules.map((rule) => (
          <li key={rule.sentence}>
            <p className="text-sm leading-relaxed text-[var(--ink-primary)]">{rule.sentence}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {rule.cues.map((cue) => (
                <li
                  key={cue}
                  className="rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-1 text-[length:var(--text-xs)] text-[var(--ink-secondary)]"
                >
                  {cue}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onContinue}
          className="btn-primary inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold"
        >
          Begin rounds →
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="btn-ghost inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm"
        >
          Skip lesson card
        </button>
      </div>
    </div>
  );
}
