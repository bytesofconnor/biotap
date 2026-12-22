"use client";

import Link from "next/link";
import { getPack, type PackSlug } from "@/content/practicePacks";
import { getSpecies } from "@/data";
import { rankForScore } from "@/domain/ranks";
import { DAILY_MULTIPLIERS } from "@/domain/scoring";
import type { RunResult } from "@/domain/types";
import { encodeRunChallenge } from "@/lib/challenge";
import { nextPackSlug } from "@/lib/packs/selectPackRounds";
import type { PackStat } from "@/lib/packs/packStats";
import { CHALLENGE_COPIED_TOAST, shareChallengeLink } from "@/lib/shareChallenge";

type Props = {
  result: RunResult;
  slug: PackSlug;
  stats: PackStat;
  completedToday: PackSlug[];
  onToast: (message: string) => void;
};

export function PackSummary({ result, slug, stats, completedToday, onToast }: Props) {
  const pack = getPack(slug);
  const rank = rankForScore(result.totalScore);
  const next = nextPackSlug(slug, completedToday);
  if (!pack) return null;

  const toast = (message: string) => {
    onToast(message);
    window.setTimeout(() => onToast(""), 1800);
  };

  const challengeFriend = async () => {
    const token = encodeRunChallenge({
      speciesIds: result.guesses.map((guess) => guess.speciesId),
      roundScores: result.guesses.map((guess) => guess.percent),
      totalScore: result.totalScore,
    });
    const outcome = await shareChallengeLink(token);
    if (outcome === "copied") toast(CHALLENGE_COPIED_TOAST);
    if (outcome === "shared") toast("Challenge shared");
  };

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-[rgba(8,16,20,0.88)] p-4 md:items-center">
      <div className="topo-card w-full max-w-[480px] rounded-[28px] p-5">
        <p className="text-xs tracking-[0.18em] text-[#e6a84c]">PACK COMPLETE · {pack.title.toUpperCase()}</p>
        <h2 className="font-serif mt-1 text-5xl text-white">
          {result.totalScore}
          <span className="text-2xl text-[#9aaba3]"> / {result.maxScore}</span>
        </h2>
        <span className="mt-3 inline-flex rounded-full bg-[#e6a84c] px-3 py-1 text-sm font-semibold text-[#1a1408]">
          {rank.title}
        </span>
        <div className="mt-4 space-y-2">
          {result.guesses.map((guess, index) => (
            <div key={guess.speciesId} className="flex items-center gap-3 text-sm">
              <span className="w-16 text-[11px] text-[#c5d2cb]">
                R{index + 1} · ×{DAILY_MULTIPLIERS[index] ?? 1}
              </span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/8">
                <span className="block h-full bg-[#4ad691]" style={{ width: `${guess.percent}%` }} />
              </span>
              <span className="truncate text-[#d5e0da]">{getSpecies(guess.speciesId).commonName}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] tracking-[0.16em] text-[#e6a84c]">FIELD LESSON</p>
        <p className="mt-1 text-sm leading-relaxed text-[#eef3ee]">{pack.lesson}</p>
        <p className="mt-3 text-xs text-[#9aaba3]">
          Best: {stats.best} · Played {stats.plays} times · Practice doesn&apos;t affect your Daily 5 streak
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={`/play?pack=${next}`}
            className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
          >
            Play Another Pack →
          </Link>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-full border border-[#e6a84c]/50 px-4 py-2 text-sm text-[#e6a84c]"
            onClick={() => void challengeFriend()}
          >
            Challenge a Friend
          </button>
          <Link
            href={`/play?pack=${slug}&replay=1`}
            className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm"
          >
            Replay Pack
          </Link>
          <Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-2 text-sm">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
