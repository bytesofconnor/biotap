"use client";

import { getSpecies } from "@/data";
import type { RunResult } from "@/domain/types";
import { versusOutcome, type ChallengePayload } from "@/lib/challenge";

type Props = {
  result: RunResult;
  challenge: ChallengePayload;
  onInspect: (index: number) => void;
  onRematch: () => void;
};

export function VersusScoreCard({ result, challenge, onInspect, onRematch }: Props) {
  const outcome = versusOutcome(result.totalScore, challenge.totalScore);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(8,16,20,0.88)] p-4 safe-pad-bottom">
      <div className="topo-card w-full max-w-xl rounded-[28px] p-5">
        <p className="text-xs tracking-[0.18em] text-[#e6a84c]">VERSUS SCORE CARD</p>
        <h2 className="font-serif mt-1 text-4xl text-white md:text-5xl">
          {result.totalScore}
          <span className="text-2xl text-[#9aaba3]"> vs {challenge.totalScore}</span>
        </h2>
        <p
          className={`mt-3 inline-flex min-h-9 items-center rounded-full px-3 py-1 text-sm font-semibold ${
            outcome.kind === "win"
              ? "bg-[#4ad691] text-[#082016]"
              : outcome.kind === "tie"
                ? "bg-[#e6a84c] text-[#1a1408]"
                : "bg-[#c47a3a] text-[#1a1408]"
          }`}
        >
          {outcome.label}
        </p>
        <p className="mt-2 text-sm text-[#c5d2cb]">
          Head-to-head with {challenge.handle}. Challenge rounds never affect your Daily 5 streak.
        </p>
        <div className="mt-4 space-y-3">
          {result.guesses.map((guess, index) => {
            const species = getSpecies(guess.speciesId);
            const theirs = challenge.roundScores[index] ?? 0;
            return (
              <button
                key={guess.speciesId}
                type="button"
                onClick={() => onInspect(index)}
                className="w-full rounded-xl bg-black/20 px-3 py-2 text-left"
              >
                <div className="flex items-center justify-between gap-3 text-[11px] tracking-[0.08em] text-[#c5d2cb]">
                  <span>
                    R{index + 1} · {species.commonName}
                  </span>
                  <span className="tabular text-white">
                    {guess.percent} / {theirs}
                  </span>
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] tracking-[0.12em] text-[#4ad691]">YOU</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                      <span className="block h-full bg-[#4ad691]" style={{ width: `${guess.percent}%` }} />
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 shrink-0 text-[10px] tracking-[0.12em] text-[#e6a84c]">THEM</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                      <span className="block h-full bg-[#e6a84c]" style={{ width: `${theirs}%` }} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            onClick={onRematch}
          >
            Send Rematch
          </button>
        </div>
      </div>
    </div>
  );
}
