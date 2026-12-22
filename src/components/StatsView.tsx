"use client";

import Link from "next/link";
import { NaturalistRankCrest } from "@/components/art/BioTapIcons";
import { artRankId } from "@/components/art/artIds";
import { FieldLogStrip, RealmMasteryCard } from "@/components/MasteryDashboard";
import { AppShell } from "@/components/AppShell";
import { todayIso, visibleStreak } from "@/domain/daily";
import { rankForScore } from "@/domain/ranks";
import { usePlayerStore } from "@/lib/player-store";

export function StatsView() {
  const { runs, atlas, stats } = usePlayerStore();

  const today = todayIso();
  const latestDaily = runs.find((run) => run.mode === "daily");
  const scoreRank = latestDaily ? rankForScore(latestDaily.totalScore) : rankForScore(stats.bestDailyScore);

  return (
    <AppShell>
      <h1 className="font-serif text-[length:var(--text-2xl)]">Field Stats</h1>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="STREAK" value={String(visibleStreak(stats.streak, today))} />
        <Tile label="BEST DAILY" value={String(stats.bestDailyScore)} />
        <Tile label="PERFECTS" value={String(stats.totalPerfects)} />
        <div className="topo-card flex min-h-[92px] flex-col justify-between rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <NaturalistRankCrest rankId={artRankId(scoreRank.id)} size={36} title={scoreRank.title} />
            <p className={`tnum text-[var(--accent-brass)] ${scoreRank.title.length > 8 ? "text-xl leading-tight" : "text-2xl"}`}>
              {scoreRank.title}
            </p>
          </div>
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">RANK</p>
        </div>
      </div>
      <div className="mt-5">
        <RealmMasteryCard atlas={atlas} />
      </div>
      <FieldLogStrip runs={runs} />
      <section className="topo-card mt-5 rounded-[24px] p-4">
        <h2 className="font-serif text-[length:var(--text-lg)]">Recent runs</h2>
        <div className="mt-3 space-y-2">
          {runs.length === 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-4">
              <p className="font-serif text-xl text-white">The notebook is still blank.</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Finish today&apos;s Daily 5 and your first field scores will land here — streak, perfects, and the
                naturalist rank that matches how well you read the bare planet.
              </p>
              <Link
                href="/play"
                className="btn-primary mt-4 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
              >
                Play Today&apos;s Globe
              </Link>
            </div>
          )}
          {runs.slice(0, 12).map((run) => (
            <div key={run.id} className="flex items-center justify-between rounded-xl bg-black/20 px-3 py-2 text-sm">
              <span className="tnum">
                {run.date} · {run.mode}
              </span>
              <span className="tnum text-[var(--accent-emerald)]">
                {run.totalScore}/{run.maxScore}
              </span>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="topo-card flex min-h-[92px] flex-col justify-between rounded-2xl p-4">
      <p className={`tnum text-[var(--accent-brass)] ${value.length > 8 ? "text-xl leading-tight" : "text-2xl"}`}>{value}</p>
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{label}</p>
    </div>
  );
}
