"use client";

import Link from "next/link";

type Props = {
  title: string;
  percent: number;
  plate: "bronze" | "silver" | "gold" | null;
  backHref: string;
  nextHref?: string | null;
  nextLabel?: string;
  examMessage?: string;
  passed?: boolean;
  onRetry?: () => void;
};

export function UnitCompletePlate({
  title,
  percent,
  plate,
  backHref,
  nextHref,
  nextLabel = "Next unit →",
  examMessage,
  passed,
  onRetry,
}: Props) {
  const plateLabel =
    plate === "gold" ? "Gold plate" : plate === "silver" ? "Silver plate" : plate === "bronze" ? "Bronze plate" : "Keep practicing";

  return (
    <div
      data-testid={examMessage ? "path-exam-result" : "path-unit-complete"}
      className="mx-auto w-full max-w-md rounded-[28px] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.5)]"
      role="dialog"
      aria-labelledby="path-complete-title"
    >
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
        {examMessage ? (passed ? "CERTIFIED" : "FIELD EXAM") : "UNIT COMPLETE"}
      </p>
      <h2 id="path-complete-title" className="font-serif mt-2 text-2xl text-[var(--ink-primary)]">
        {title}
      </h2>
      <p className="tnum mt-4 text-5xl text-[var(--accent-emerald)]">{percent}%</p>
      {examMessage ? (
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{examMessage}</p>
      ) : (
        <p className="mt-3 text-sm text-[var(--ink-secondary)]">{plateLabel}</p>
      )}
      <div className="mt-6 flex flex-col gap-2">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold"
          >
            {nextLabel}
          </button>
        ) : nextHref ? (
          <Link
            href={nextHref}
            className="btn-primary inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-semibold"
          >
            {nextLabel}
          </Link>
        ) : null}
        <Link
          href={backHref}
          className="btn-ghost inline-flex min-h-11 items-center justify-center rounded-full px-4 text-sm"
        >
          Back to path
        </Link>
      </div>
    </div>
  );
}
