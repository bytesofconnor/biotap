"use client";

import Link from "next/link";
import { FieldLogStrip, RealmMasteryCard } from "@/components/MasteryDashboard";
import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG } from "@/data";
import { overallMasteryPercent, rankForProgress } from "@/domain/atlas";
import { todayIso, visibleStreak } from "@/domain/daily";
import { rankForScore } from "@/domain/ranks";
import { usePlayerStore } from "@/lib/player-store";

export function StatsView() {
  const { runs, atlas, stats } = usePlayerStore();

  const today = todayIso();
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankForProgress(atlas.length, mastery);
  const latestDaily = runs.find((run) => run.mode === "daily");
  const scoreRank = latestDaily ? rankForScore(latestDaily.totalScore) : null;

  return (
    <div className="min-h-[100dvh] overflow-x-hidden pb-12">
      <TopNav />
      <main className="mx-auto w-full max-w-4xl px-4 md:px-6">
        <h1 className="font-serif text-4xl">Field Stats</h1>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="STREAK" value={String(visibleStreak(stats.streak, today))} />
          <Tile label="BEST DAILY" value={String(stats.bestDailyScore)} />
          <Tile label="PERFECTS" value={String(stats.totalPerfects)} />
          <Tile label="RANK" value={scoreRank?.title ?? rank.title} />
        </div>
        <div className="mt-5">
          <RealmMasteryCard atlas={atlas} />
        </div>
        <FieldLogStrip runs={runs} />
        <section className="topo-card mt-5 rounded-[24px] p-4">
          <h2 className="font-serif text-2xl">Recent runs</h2>
          <div className="mt-3 space-y-2">
            {runs.length === 0 && (
              <div className="rounded-2xl border border-white/8 bg-black/20 p-4">
                <p className="font-serif text-xl text-white">The notebook is still blank.</p>
                <p className="mt-2 text-sm leading-relaxed text-[#c5d2cb]">
                  Finish today&apos;s Daily 5 and your first field scores will land here — streak, perfects, and the
                  naturalist rank that matches how well you read the bare planet.
                </p>
                <Link
                  href="/play"
                  className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
                >
                  Play Today&apos;s Globe
                </Link>
              </div>
            )}
            {runs.slice(0, 12).map((run) => (
              <div key={run.id} className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2 text-sm">
                <span>
                  {run.date} · {run.mode}
                </span>
                <span className="tabular text-[#4ad691]">
                  {run.totalScore}/{run.maxScore}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="topo-card rounded-2xl p-4">
      <p className="tabular text-2xl text-[#e6a84c]">{value}</p>
      <p className="text-[10px] tracking-[0.16em] text-[#9aaba3]">{label}</p>
    </div>
  );
}
