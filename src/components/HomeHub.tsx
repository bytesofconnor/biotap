"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { HomePathsCard } from "@/components/paths/HomePathsCard";
import { PracticePacksSection } from "@/components/PracticePacksSection";
import { LazyHeroGlobe } from "@/components/art/LazyHeroGlobe";
import { PriorDaysModal } from "@/components/PriorDaysModal";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { AppShell } from "@/components/AppShell";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { overallMasteryPercent, rankForProgress, realmMastery } from "@/domain/atlas";
import { rankForScore } from "@/domain/ranks";
import { storiesUnlocked, storyCardForRound } from "@/domain/stories";
import {
  buildDailyPuzzle,
  findRunSafe,
  formatDisplayDate,
  todayIso,
  visibleStreak,
} from "@/lib/hub";
import { liveConvexReadable } from "@/lib/convexLive";
import { flushModeRunRetryQueue } from "@/lib/convexModeRuns";
import { flushAtlasRetryQueue, flushRunRetryQueue } from "@/lib/storage";
import { usePlayerStore } from "@/lib/player-store";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { FlightDownload } from "@/components/FlightDownload";
import { dailyModeCta, readDailyModeStatus } from "@/lib/dailyModeStatus";

function subscribeDailyModeStatus(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("focus", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("focus", listener);
  };
}

const IDLE_MODE_STATUS = JSON.stringify({ connections: "idle", cousins: "idle", transect: "idle" });

export function HomeHub() {
  const { runs, atlas, stats, settings } = usePlayerStore();
  const ready = true;
  const today = todayIso();
  const [priorOpen, setPriorOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [liveStats, setLiveStats] = useState<{ avgScore: number; percentile: number | null } | null>(null);
  const modeStatus = useSyncExternalStore(
    subscribeDailyModeStatus,
    () => JSON.stringify(readDailyModeStatus(today)),
    () => IDLE_MODE_STATUS,
  );
  const parsedModeStatus = JSON.parse(modeStatus) as ReturnType<typeof readDailyModeStatus>;
  const router = useRouter();
  const warmPlay = () => {
    router.prefetch("/play/daily");
  };

  useEffect(() => {
    if (settings.startOnTodaysGlobe) {
      router.replace("/play/daily");
    }
  }, [router, settings.startOnTodaysGlobe]);

  useEffect(() => {
    void flushRunRetryQueue();
    void flushAtlasRetryQueue();
    void flushModeRunRetryQueue();
    if (new URLSearchParams(window.location.search).get("packs") === "open") {
      document.getElementById("practice-packs")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    if (!liveConvexReadable()) return;
    let cancelled = false;
    void fetch(`/api/biotap/daily-stats?dateKey=${today}&mode=daily`)
      .then((response) => response.json())
      .then((payload: { live?: boolean; avgScore?: number | null; totalPlayers?: number; percentile?: number | null }) => {
        if (cancelled) return;
        if (payload.live && typeof payload.avgScore === "number" && (payload.totalPlayers ?? 0) > 0) {
          setLiveStats({ avgScore: payload.avgScore, percentile: payload.percentile ?? null });
        } else {
          setLiveStats(null);
        }
      })
      .catch(() => {
        if (!cancelled) setLiveStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [today]);

  const puzzle = useMemo(() => buildDailyPuzzle(SPECIES_CATALOG, today, "daily"), [today]);
  const todayRun = findRunSafe(runs, today, "daily");
  // Completed Daily summaries keep the species the player actually guessed,
  // even if today's 3D-only puzzle was rebuilt after that run.
  const storyRounds = todayRun
    ? todayRun.guesses.map((guess, index) => ({ index, speciesId: guess.speciesId }))
    : puzzle.rounds;
  const streak = visibleStreak(stats.streak, today);
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankForProgress(atlas.length, mastery);
  const scoreRank = todayRun ? rankForScore(todayRun.totalScore) : null;
  const realms = realmMastery(SPECIES_CATALOG, atlas);
  const avgMastery = Math.round(realms.reduce((sum, row) => sum + row.percent, 0) / realms.length);

  return (
    <AppShell>
      <div className="flex flex-col gap-[var(--space-section)]">
        <section className="topo-card overflow-hidden rounded-[28px] p-[var(--pad-card)]">
          <div className="grid items-center gap-5 md:grid-cols-[280px_1fr]">
            <div className="relative mx-auto h-[240px] w-[240px] overflow-hidden rounded-full border border-[var(--border-default)] shadow-[0_0_40px_rgba(74,214,145,0.12)] md:h-[270px] md:w-[270px]">
              <GlobeErrorBoundary>
                <LazyHeroGlobe className="h-full w-full" />
              </GlobeErrorBoundary>
            </div>
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                    BIOTAP · DAILY NATURAL SCIENCE
                  </p>
                  <h1 className="font-serif mt-1 text-[length:var(--text-2xl)] text-[var(--ink-primary)]">Living Earth</h1>
                </div>
                <p className="font-serif text-lg text-[var(--ink-secondary)]">{formatDisplayDate(today)}</p>
              </div>
              <Link href="/profile" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <StatTile label="STREAK" value={ready ? String(streak) : "—"} tone="brass" />
                <StatTile
                  label={scoreRank ? scoreRank.title.toUpperCase() : "SCORE"}
                  value={todayRun ? String(todayRun.totalScore) : "—"}
                  tone="sage"
                />
                {liveStats ? (
                  <StatTile label="GLOBAL AVG" value={String(liveStats.avgScore)} tone="brass" />
                ) : (
                  <StatTile
                    label="BEST DAILY"
                    value={ready && stats.bestDailyScore > 0 ? String(stats.bestDailyScore) : "—"}
                    tone="brass"
                  />
                )}
                <StatTile
                  label="SPECIES FOUND"
                  value={ready ? String(atlas.length) : "—"}
                  tone="sage"
                />
              </Link>
              {liveStats && todayRun && liveStats.percentile != null && (
                <p className="mt-3 text-sm text-[var(--accent-emerald)]">
                  Better than {liveStats.percentile}% of naturalists today
                </p>
              )}
              <div className="mt-4">
                <p className="mb-2 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">TODAY&apos;S 5 ROUNDS</p>
                <div className="grid grid-cols-5 gap-2">
                  {puzzle.rounds.map((round) => {
                    const guess = todayRun?.guesses[round.index];
                    return (
                      <div
                        key={round.speciesId}
                        className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-1 py-2 text-center sm:px-2"
                      >
                        <p className="tnum text-lg text-[var(--accent-emerald)]">{guess ? guess.percent : "—"}</p>
                        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.02em] text-[var(--ink-muted)]">
                          ROUND {round.index + 1}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {todayRun ? (
                  <>
                    <p className="inline-flex min-h-11 items-center text-sm font-semibold tracking-[0.04em] text-[var(--accent-emerald)]">
                      Completed Today
                    </p>
                    <Link
                      href="/play/daily"
                      onPointerEnter={warmPlay}
                      onTouchStart={warmPlay}
                      className="btn-primary inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2.5 text-sm shadow-[0_8px_24px_rgba(230,168,76,0.28)] md:px-5"
                    >
                      View Summary
                    </Link>
                    <Link
                      href="/play/daily?mode=endless"
                      className="btn-ghost inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm"
                    >
                      Practice
                    </Link>
                  </>
                ) : (
                <Link
                  href="/play/daily"
                  onPointerEnter={warmPlay}
                  onTouchStart={warmPlay}
                  className="btn-primary inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2.5 text-sm shadow-[0_8px_24px_rgba(230,168,76,0.28)] md:px-5"
                >
                  Play Today&apos;s 5 →
                </Link>
                )}
                <button
                  type="button"
                  onClick={() => setPriorOpen(true)}
                  className="btn-ghost inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm"
                >
                  Prior Days
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="btn-ghost inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 py-2 text-sm"
                >
                  Field Guide
                </button>
              </div>
            </div>
          </div>
        </section>

        <FlightDownload />

        <Link href="/why" className="why-home-invite card-interactive topo-card" data-testid="home-why-invite">
          <span>
            <strong>Why does life live where it does?</strong>
            <em>A short field-atlas invitation to islands, ranges, and the living puzzle of Earth.</em>
          </span>
          <span aria-hidden="true" className="shrink-0 text-[var(--accent-brass)]">
            →
          </span>
        </Link>

        <section className="topo-card rounded-[28px] p-[var(--pad-card)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-[length:var(--text-lg)]">Today&apos;s Field Stories</h2>
            <p className="text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
              {todayRun ? "Unlocked — tap a story" : "Locked until you finish today's Daily 5"}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {storyRounds.map((round) => {
              const species = getSpecies(round.speciesId);
              const unlocked = storiesUnlocked(todayRun);
              const card = storyCardForRound(species, round.index, unlocked);
              if (card.kind === "revealed") {
                return (
                  <Link
                    key={species.id}
                    href={`/atlas?species=${card.speciesId}`}
                    className="card-interactive flex h-full flex-col rounded-2xl p-2"
                  >
                    <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-xl bg-black/30">
                      <SpecimenPhoto
                        speciesId={card.speciesId}
                        src={card.photoUrl}
                        alt={card.commonName}
                        variant="plate"
                        className="h-full w-full"
                      />
                      <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs">
                        {card.roundNumber}
                      </span>
                    </div>
                    <p className="mt-auto font-serif text-sm leading-snug text-[var(--ink-primary)]">{card.title}</p>
                  </Link>
                );
              }
              return (
                <article
                  key={`locked-${round.index}`}
                  className="card-locked flex h-full flex-col rounded-2xl p-2"
                >
                  <span className="sr-only">Locked until today&apos;s Daily 5 is complete</span>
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
                  <p className="mt-auto font-serif text-sm leading-snug text-[var(--ink-primary)]">{card.title}</p>
                </article>
              );
            })}
          </div>
          {!todayRun && (
            <p className="mt-4 text-sm text-[var(--ink-muted)]">Finish Daily 5 to unlock →</p>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Link href="/connections" className="card-interactive topo-card flex h-full min-h-[156px] flex-col justify-between rounded-[24px] p-4">
            <div>
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">DAILY GRID</p>
              <h3 className="font-serif mt-1 text-2xl leading-tight">BioConnections</h3>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Sort sixteen species into four nature groups. A new field puzzle every day.
              </p>
            </div>
            <p className="mt-4 text-sm text-[var(--accent-brass)]">
              {dailyModeCta(parsedModeStatus.connections, "Play today’s grid →", "Continue today’s grid →", "Review today’s grid →")}
            </p>
          </Link>
          <Link href="/cousins" className="card-interactive topo-card flex h-full min-h-[156px] flex-col justify-between rounded-[24px] p-4">
            <div>
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">3D FACE-OFF</p>
              <h3 className="font-serif mt-1 text-2xl">Relatives or Lookalikes?</h3>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Swivel two lookalike animals and call close family or distant lookalikes.
              </p>
            </div>
            <p className="mt-4 text-sm text-[var(--accent-brass)]">
              {dailyModeCta(parsedModeStatus.cousins, "Play today's 5 →", "Continue face-off →", "Review face-off →")}
            </p>
          </Link>
          <Link href="/birds" className="card-interactive topo-card flex h-full min-h-[156px] flex-col justify-between rounded-[24px] p-4">
            <div>
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">BIRDS MODE</p>
              <h3 className="font-serif mt-1 text-2xl">Birdsong</h3>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Identify 5 birds by song, specimen, and native range — field recordings with the 3D model or photo.
              </p>
            </div>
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
          <Link href="/profile" className="card-interactive topo-card flex h-full min-h-[156px] flex-col justify-between rounded-[24px] p-4">
            <div>
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-emerald)]">NATURALIST RANK</p>
              <h3 className="font-serif mt-1 text-2xl">{rank.title}</h3>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                {atlas.length} species discovered · {avgMastery}% realm mastery
              </p>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full border border-[var(--track-border)] bg-[var(--track-bg)]">
              <div className="h-full bg-[var(--accent-emerald)]" style={{ width: `${mastery}%` }} />
            </div>
          </Link>
          <Link href="/play/daily?mode=endless" className="card-interactive topo-card flex h-full min-h-[156px] flex-col justify-between rounded-[24px] p-4">
            <div>
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-secondary)]">PRACTICE</p>
              <h3 className="font-serif mt-1 text-2xl">Endless Field Run</h3>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Read the bare planet until climate, elevation, and coastlines feel familiar.
              </p>
            </div>
            <p className="mt-4 text-sm text-[var(--accent-brass)]">Start Run →</p>
          </Link>
        </section>

        <Link
          href="/transect"
          className="card-interactive topo-card flex min-h-[132px] flex-col justify-between rounded-[24px] p-4"
          data-testid="home-transect-card"
        >
          <div>
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">VERTICAL TRANSECT</p>
            <h3 className="font-serif mt-1 text-2xl">Depth to peaks</h3>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Place five species on Earth’s vertical slice, from deep ocean water to high alpine ridges.
            </p>
          </div>
          <p className="mt-4 text-sm text-[var(--accent-brass)]">
            {dailyModeCta(parsedModeStatus.transect, "Play Transect →", "Continue Transect →", "Review Transect →")}
          </p>
        </Link>

        <HomePathsCard />
        <PracticePacksSection />
      </div>
      <PriorDaysModal open={priorOpen} onClose={() => setPriorOpen(false)} />
      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </AppShell>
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
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-3">
      <p className={`tnum text-2xl ${tone === "brass" ? "text-[var(--accent-brass)]" : "text-[var(--accent-emerald)]"}`}>{value}</p>
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{label}</p>
    </div>
  );
}
