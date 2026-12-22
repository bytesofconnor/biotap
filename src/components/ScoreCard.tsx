"use client";

import Link from "next/link";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { overallMasteryPercent, rankProgress } from "@/domain/atlas";
import { scoreTone } from "@/domain/scoring";
import type { RunResult } from "@/domain/types";
import { loadAtlas, loadStats } from "@/lib/storage";

type Props = {
  result: RunResult;
  shareText: string;
  onInspect: (index: number) => void;
  onToast: (message: string) => void;
};

export function ScoreCard({ result, shareText, onInspect, onToast }: Props) {
  const atlas = loadAtlas();
  const stats = loadStats();
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankProgress(atlas.length, mastery);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#081018]/78 p-4 backdrop-blur-sm safe-pad-bottom">
      <div className="topo-card w-full max-w-xl rounded-[28px] p-5">
        <p className="text-xs tracking-[0.18em] text-[#e6a84c]">DAILY SCORE CARD</p>
        <h2 className="font-serif mt-1 text-5xl text-white">
          {result.totalScore}
          <span className="text-2xl text-[#9aaba3]"> / {result.maxScore}</span>
        </h2>
        <p className="mt-1 text-sm text-[#c5d2cb]">
          Streak {stats.streak.current} · {rank.current.title}
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
          <div className="h-full bg-[#4ad691]" style={{ width: `${rank.percent}%` }} />
        </div>
        <div className="mt-4 grid grid-cols-5 gap-2">
          {result.guesses.map((guess, index) => {
            const species = getSpecies(guess.speciesId);
            const tone = scoreTone(guess.percent);
            const color =
              tone === "perfect"
                ? "bg-[#4ad691] text-[#082016]"
                : tone === "strong"
                  ? "bg-[#e6a84c] text-[#1a1408]"
                  : tone === "fair"
                    ? "bg-[#c47a3a] text-white"
                    : "bg-white/10 text-[#eef3ee]";
            return (
              <button
                key={guess.speciesId}
                type="button"
                onClick={() => onInspect(index)}
                className={`min-h-11 rounded-xl px-1 py-3 text-center ${color}`}
              >
                <p className="tabular text-lg font-semibold">{guess.percent}</p>
                <p className="truncate text-[10px]">{species.commonName}</p>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            onClick={async () => {
              await navigator.clipboard.writeText(shareText);
              onToast("Copied to clipboard");
              window.setTimeout(() => onToast(""), 1800);
            }}
          >
            Share Result
          </button>
          <Link href="/play?mode=birds" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm">
            Play Birds Mode
          </Link>
          <Link href="/atlas" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm">
            Explore Field Atlas
          </Link>
        </div>
      </div>
    </div>
  );
}
