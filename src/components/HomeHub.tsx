"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { PracticePacksSection } from "@/components/PracticePacksSection";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { PriorDaysModal } from "@/components/PriorDaysModal";
import { SpecimenImage } from "@/components/SpecimenImage";
import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { overallMasteryPercent, rankForProgress, realmMastery } from "@/domain/atlas";
import { rankForScore } from "@/domain/ranks";
import { communityRoundAverages } from "@/domain/community";
import { storiesUnlocked, storyCardForRound } from "@/domain/stories";
import {
  buildDailyPuzzle,
  findRunSafe,
  formatDisplayDate,
  globalAverageForDate,
  todayIso,
  visibleStreak,
} from "@/lib/hub";
import { usePlayerStore } from "@/lib/player-store";

export function HomeHub() {
  const { runs, atlas, stats } = usePlayerStore();
  const ready = true;
  const today = todayIso();
  const [priorOpen, setPriorOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const router = useRouter();
  const warmPlay = () => {
    router.prefetch("/play");
  };

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("packs") === "open") {
      document.getElementById("practice-packs")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const puzzle = useMemo(() => buildDailyPuzzle(SPECIES_CATALOG, today, "daily"), [today]);
  const todayRun = findRunSafe(runs, today, "daily");
  const streak = visibleStreak(stats.streak, today);
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankForProgress(atlas.length, mastery);
  const scoreRank = todayRun ? rankForScore(todayRun.totalScore) : null;
  const realms = realmMastery(SPECIES_CATALOG, atlas);
  const avgMastery = Math.round(realms.reduce((sum, row) => sum + row.percent, 0) / realms.length);

  return (
    <div className="min-h-[100dvh] overflow-x-hidden pb-16">
      <TopNav />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 md:px-6">
        <section className="topo-card overflow-hidden rounded-[28px] p-4 md:p-6">
          <div className="grid items-center gap-5 md:grid-cols-[280px_1fr]">
            <div className="relative mx-auto h-[240px] w-[240px] overflow-hidden rounded-full border border-white/10 shadow-[0_0_40px_rgba(74,214,145,0.12)] md:h-[270px] md:w-[270px]">
              <GlobeCanvas className="h-full w-full" framing="home" interactive={false} autoRotate />
            </div>
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.22em] text-[#e6a84c]">
                    BIOTAP · DAILY NATURAL SCIENCE
                  </p>
                  <h1 className="font-serif mt-1 text-3xl text-white md:text-4xl">Living Earth</h1>
                </div>
                <p className="font-serif text-lg text-[#d7e2db]">{formatDisplayDate(today)}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <StatTile label="STREAK" value={ready ? String(streak) : "—"} tone="brass" />
                <StatTile
                  label={scoreRank ? scoreRank.title.toUpperCase() : "SCORE"}
                  value={todayRun ? String(todayRun.totalScore) : "—"}
                  tone="sage"
                />
                <StatTile label="GLOBAL AVG" value={String(globalAverageForDate(today))} tone="brass" />
                <StatTile
                  label="PERFECTS"
                  value={ready ? String(stats.totalPerfects) : "—"}
                  tone="sage"
                />
              </div>
              <div className="mt-4">
                <p className="mb-2 text-xs tracking-[0.16em] text-[#9aaba3]">TODAY&apos;S 5 SPECIES PERFORMANCE</p>
                <div className="grid grid-cols-5 gap-2">
                  {puzzle.rounds.map((round) => {
                    const guess = todayRun?.guesses[round.index];
                    const averages = communityRoundAverages(today, puzzle.rounds, "daily");
                    const community = averages[round.index] ?? 0;
                    return (
                      <div
                        key={round.speciesId}
                        className="rounded-xl border border-white/6 bg-black/20 px-2 py-2 text-center"
                      >
                        <p className="tabular text-lg text-[#4ad691]">{community}</p>
                        <p className="text-[10px] tracking-wide text-[#9aaba3]">AVG</p>
                        {guess && (
                          <p className="tabular mt-1 text-xs text-[#e6a84c]">YOU {guess.percent}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  href="/play"
                  onPointerEnter={warmPlay}
                  onTouchStart={warmPlay}
                  className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-5 py-2.5 text-sm font-semibold text-[#1a1408] shadow-[0_8px_24px_rgba(230,168,76,0.28)]"
                >
                  Play Today&apos;s Globe →
                </Link>
                <button
                  type="button"
                  onClick={() => setPriorOpen(true)}
                  className="inline-flex min-h-11 items-center rounded-full border border-white/10 px-4 py-2 text-sm text-[#d5e0da] hover:bg-white/5"
                >
                  Prior Days
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="inline-flex min-h-11 items-center rounded-full border border-white/10 px-4 py-2 text-sm text-[#d5e0da] hover:bg-white/5"
                >
                  Field Guide
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="topo-card rounded-[28px] p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-2xl">Today&apos;s Field Stories</h2>
            <p className="text-xs text-[#9aaba3]">
              {todayRun ? "Unlocked — tap a story" : "Locked until you finish today's Daily 5"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {puzzle.rounds.map((round) => {
              const species = getSpecies(round.speciesId);
              const unlocked = storiesUnlocked(todayRun);
              const card = storyCardForRound(species, round.index, unlocked);
              if (card.kind === "revealed") {
                return (
                  <Link
                    key={species.id}
                    href={`/atlas?species=${card.speciesId}`}
                    className="rounded-2xl border border-white/6 bg-black/15 p-2 hover:border-[#e6a84c]/40"
                  >
                    <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-xl bg-black/30">
                      <SpecimenImage
                        src={card.photoUrl}
                        alt={card.commonName}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs">
                        {card.roundNumber}
                      </span>
                    </div>
                    <p className="font-serif text-sm leading-snug text-[#eef3ee]">{card.title}</p>
                  </Link>
                );
              }
              return (
                <div key={`locked-${round.index}`} className="rounded-2xl border border-white/6 bg-black/15 p-2">
                  <div className="story-lock-plate relative mb-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl">
                    <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs">
                      {card.roundNumber}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6a84c]/35 bg-black/35 text-[#e6a84c]">
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <rect x="5" y="11" width="14" height="9" rx="2" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                      </svg>
                    </span>
                  </div>
                  <p className="font-serif text-sm leading-snug text-[#eef3ee]">{card.title}</p>
                </div>
              );
            })}
          </div>
          {!todayRun && (
            <div className="mt-4 flex justify-center">
              <Link
                href="/play"
                onPointerEnter={warmPlay}
                onTouchStart={warmPlay}
                className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
              >
                Play Today&apos;s Globe
              </Link>
            </div>
          )}
        </section>

        <section className="grid gap-3 md:grid-cols-3">
          <Link href="/play?mode=birds" className="topo-card rounded-[24px] p-4 hover:border-[#e6a84c]/30">
            <p className="text-xs tracking-[0.18em] text-[#e6a84c]">BIRDS MODE</p>
            <h3 className="font-serif mt-1 text-2xl">Birdsong</h3>
            <p className="mt-1 text-sm text-[#b7c6be]">
              Identify 5 birds by song and native range — 5-second field recordings with optional photo hint.
            </p>
            <div className="mt-4 flex h-10 items-end gap-1">
              {[8, 16, 10, 22, 14, 26, 12, 18, 9, 20, 11, 15].map((h, i) => (
                <span
                  key={i}
                  className="w-1.5 rounded-full bg-[#e6a84c]"
                  style={{ height: `${h}px`, opacity: 0.45 + (i % 4) * 0.12 }}
                />
              ))}
            </div>
          </Link>
          <Link href="/atlas" className="topo-card rounded-[24px] p-4 hover:border-[#4ad691]/30">
            <p className="text-xs tracking-[0.18em] text-[#4ad691]">FIELD ATLAS</p>
            <h3 className="font-serif mt-1 text-2xl">{rank.title}</h3>
            <p className="mt-1 text-sm text-[#b7c6be]">
              {atlas.length} species discovered · {avgMastery}% realm mastery
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/8">
              <div className="h-full bg-[#4ad691]" style={{ width: `${mastery}%` }} />
            </div>
          </Link>
          <Link href="/play?mode=endless" className="topo-card rounded-[24px] p-4 hover:border-white/20">
            <p className="text-xs tracking-[0.18em] text-[#d7e2db]">PRACTICE</p>
            <h3 className="font-serif mt-1 text-2xl">Endless Field Run</h3>
            <p className="mt-1 text-sm text-[#b7c6be]">
              Read the bare planet until climate, elevation, and coastlines feel familiar.
            </p>
          </Link>
        </section>

        <PracticePacksSection />
      </main>
      <PriorDaysModal open={priorOpen} onClose={() => setPriorOpen(false)} />
      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}

function StatTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "brass" | "sage";
}) {
  return (
    <div className="rounded-2xl border border-white/6 bg-black/20 px-3 py-3">
      <p className={`tabular text-2xl ${tone === "brass" ? "text-[#e6a84c]" : "text-[#4ad691]"}`}>{value}</p>
      <p className="text-[10px] tracking-[0.16em] text-[#9aaba3]">{label}</p>
    </div>
  );
}
