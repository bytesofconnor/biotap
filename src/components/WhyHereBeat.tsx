"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { revealTakeaway } from "@/domain/reveal-copy";
import { formatKm } from "@/domain/scoring";
import type { WhyHereOutcome, WhyHereRound } from "@/domain/whyHereQuiz";

type Props = {
  speciesName: string;
  percent: number;
  distanceKm: number;
  insideRange: boolean;
  round: WhyHereRound;
  outcome: WhyHereOutcome | null;
  whyHere: string;
  compact?: boolean;
  onChoose: (driverId: string) => void;
  onSkip: () => void;
  onContinue?: () => void;
  continueLabel?: string;
};

export function WhyHereBeat({
  speciesName,
  percent,
  distanceKm,
  insideRange,
  round,
  outcome,
  whyHere,
  compact = false,
  onChoose,
  onSkip,
  onContinue,
  continueLabel = "See pin reveal →",
}: Props) {
  const answered = outcome === "correct" || outcome === "wrong";
  const [chosenId, setChosenId] = useState<string | null>(null);
  const insightRef = useRef<HTMLParagraphElement | null>(null);
  const distanceLabel = insideRange || distanceKm <= 0 ? "Direct hit" : `${formatKm(distanceKm)} away`;
  const footerSurface = compact ? "bg-[rgba(10,19,15,0.96)]" : "bg-[var(--surface-card)]";

  useLayoutEffect(() => {
    if (!answered) return;
    insightRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [answered, outcome]);

  return (
    <section
      data-testid="why-here-beat"
      data-why-here-outcome={outcome ?? "pending"}
      className={`why-here-beat flex min-h-0 min-w-0 max-w-full flex-1 flex-col ${compact ? "why-here-beat-compact" : ""}`}
      aria-labelledby="why-here-question"
    >
      <div
        data-testid="why-here-scroll"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              WHY HERE?
            </p>
            <h2 className="mt-0.5 break-words font-serif text-[1.15rem] leading-tight text-white sm:text-xl">
              {speciesName}
            </h2>
          </div>
          <div className="shrink-0 text-right">
            <p className="tnum text-sm font-semibold text-white" data-testid="why-here-pin-score">
              Pin {percent}/100
            </p>
            <p className="text-[11px] text-[var(--ink-secondary)]" data-testid="why-here-distance">
              {distanceLabel}
            </p>
          </div>
        </div>

        <p
          id="why-here-question"
          className="mt-2 text-pretty text-[15px] leading-snug text-[#eef3ee]"
          data-testid="why-here-question"
        >
          {round.question}
        </p>

        <div
          className="mt-2.5 grid min-w-0 gap-2"
          role="group"
          aria-label="Nature instinct choices"
        >
          {round.options.map((option) => {
            const selectedCorrect = answered && option.correct;
            const selectedWrong = outcome === "wrong" && !option.correct;
            const tone = selectedCorrect
              ? "why-here-option-correct"
              : selectedWrong
                ? "why-here-option-wrong"
                : "";
            return (
              <button
                key={option.id}
                type="button"
                data-testid={`why-here-option-${option.id}`}
                data-correct={option.correct ? "true" : "false"}
                disabled={Boolean(outcome)}
                aria-pressed={chosenId ? chosenId === option.id : undefined}
                onClick={() => {
                  setChosenId(option.id);
                  onChoose(option.id);
                }}
                className={`why-here-option flex min-h-12 w-full min-w-0 cursor-pointer flex-col items-stretch justify-center gap-1 rounded-2xl border px-3 py-2 text-left ${tone}`}
              >
                <span className="min-w-0 break-words text-sm font-semibold text-white">{option.title}</span>
                {selectedCorrect ? (
                  <span className="text-[11px] font-semibold tracking-[0.04em] text-[#4ad691]">
                    Field Instinct Earned
                  </span>
                ) : null}
                {outcome === "wrong" && option.correct ? (
                  <span className="text-[11px] font-semibold tracking-[0.04em] text-[#e6c68a]">See Why</span>
                ) : null}
                <span className="block break-words text-[12px] leading-snug text-[var(--ink-secondary)]">
                  {option.cue}
                </span>
              </button>
            );
          })}
        </div>

        {outcome === "wrong" ? (
          <p
            className="mt-2 text-[12px] font-semibold tracking-[0.04em] text-[#e6c68a]"
            data-testid="why-here-feedback"
            aria-live="polite"
          >
            Good Guess — See Why
          </p>
        ) : null}
        {outcome === "correct" ? (
          <p
            className="mt-2 text-[12px] font-semibold tracking-[0.04em] text-[#4ad691]"
            data-testid="why-here-feedback"
            aria-live="polite"
          >
            Field Instinct Earned
          </p>
        ) : null}

        {answered ? (
          <p
            ref={insightRef}
            className="mt-1.5 text-pretty break-words pb-1 text-[13px] leading-snug text-[#eef3ee]"
            data-testid="why-here-insight"
          >
            {revealTakeaway(whyHere)}
          </p>
        ) : null}
      </div>

      <div
        data-testid="why-here-footer"
        className={`relative z-[1] mt-2 flex shrink-0 flex-col ${footerSurface}`}
      >
        {answered && onContinue ? (
          <button
            type="button"
            data-testid="why-here-continue"
            onClick={onContinue}
            className="btn-primary inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm"
          >
            {continueLabel}
          </button>
        ) : (
          <button
            type="button"
            data-testid="why-here-skip"
            onClick={onSkip}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-3 text-[13px] text-[var(--ink-muted)]"
          >
            Skip to reveal
          </button>
        )}
      </div>
    </section>
  );
}
