"use client";

import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG } from "@/data";
import { overallMasteryPercent, rankForProgress } from "@/domain/atlas";
import { todayIso, visibleStreak } from "@/domain/daily";
import { usePlayerStore } from "@/lib/player-store";

export function StatsView() {
  const { runs, atlas, stats } = usePlayerStore();

  const today = todayIso();
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankForProgress(atlas.length, mastery);

  return (
    <div className="min-h-[100dvh] overflow-x-hidden pb-12">
      <TopNav />
      <main className="mx-auto w-full max-w-4xl px-4 md:px-6">
        <h1 className="font-serif text-4xl">Field Stats</h1>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="STREAK" value={String(visibleStreak(stats.streak, today))} />
          <Tile label="BEST DAILY" value={String(stats.bestDailyScore)} />
          <Tile label="PERFECTS" value={String(stats.totalPerfects)} />
          <Tile label="RANK" value={rank.title} />
        </div>
        <section className="topo-card mt-5 rounded-[24px] p-4">
          <h2 className="font-serif text-2xl">Recent runs</h2>
          <div className="mt-3 space-y-2">
            {runs.length === 0 && <p className="text-sm text-[#9aaba3]">No runs yet. Play today&apos;s globe.</p>}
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
