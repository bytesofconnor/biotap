"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { HomeDistributionChart } from "@/components/HomeDistributionChart";
import { HomePathsCard } from "@/components/paths/HomePathsCard";
import { PracticePacksSection } from "@/components/PracticePacksSection";
import { LazyHeroGlobe } from "@/components/art/LazyHeroGlobe";
import { PriorDaysModal } from "@/components/PriorDaysModal";
import { AppShell } from "@/components/AppShell";
import { FieldStories } from "@/components/FieldStories";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { selectDailyFieldStories } from "@/domain/stories";
import { overallMasteryPercent, rankForProgress, rankProgress, realmMastery } from "@/domain/atlas";
import { puzzleNumberForDate } from "@/domain/daily";
import { rankForScore } from "@/domain/ranks";
import {
  buildDailyPuzzle,
  findRunSafe,
  formatDisplayDate,
  todayIso,
  visibleStreak,
} from "@/lib/hub";
import { liveConvexReadable } from "@/lib/convexLive";
import { atlasChipForStats, fetchSpeciesStats, type PublicSpeciesStats } from "@/lib/convexSpeciesStats";
import { flushModeRunRetryQueue } from "@/lib/convexModeRuns";
import { flushAtlasRetryQueue, flushRunRetryQueue } from "@/lib/storage";
import { usePlayerStore } from "@/lib/player-store";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { dailyModeCta, readDailyModeStatus } from "@/lib/dailyModeStatus";
import { readDeepTimeRun } from "@/lib/deepTimeStorage";
import { histogramHasSample, isDailyHistogram, rankFieldCopy, todayFieldNotes } from "@/lib/homeFieldCopy";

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

const NATURALIST_LEVEL: Record<string, number> = {
  "trail-scribe": 1,
  "ridge-walker": 2,
  "canopy-reader": 3,
  "range-mapper": 4,
  "realm-naturalist": 5,
  "field-naturalist": 6,
};

type LiveDailyStats = {
  avgScore: number;
  totalPlayers: number;
  percentile: number | null;
  histogramBuckets: number[] | null;
};

export function HomeHub() {
  const { runs, atlas, stats, settings, displayName } = usePlayerStore();
  const today = todayIso();
  const [priorOpen, setPriorOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveDailyStats | null>(null);
  const [speciesStats, setSpeciesStats] = useState<PublicSpeciesStats[]>([]);
  const modeStatus = useSyncExternalStore(
    subscribeDailyModeStatus,
    () => JSON.stringify(readDailyModeStatus(today)),
    () => IDLE_MODE_STATUS,
  );
  const parsedModeStatus = JSON.parse(modeStatus) as ReturnType<typeof readDailyModeStatus>;
  const deepTimeDone = useSyncExternalStore(
    subscribeDailyModeStatus,
    () => Boolean(readDeepTimeRun(today)),
    () => false,
  );
  const router = useRouter();
  const warmPlay = () => {
    router.prefetch("/play/daily");
  };
  const todayRun = findRunSafe(runs, today, "daily");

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
    const params = new URLSearchParams({ dateKey: today, mode: "daily" });
    if (todayRun) params.set("score", String(todayRun.totalScore));
    void fetch(`/api/biotap/daily-stats?${params.toString()}`)
      .then((response) => response.json())
      .then(
        (payload: {
          live?: boolean;
          avgScore?: number | null;
          totalPlayers?: number;
          percentile?: number | null;
          histogramBuckets?: unknown;
        }) => {
          if (cancelled) return;
          if (payload.live && typeof payload.avgScore === "number" && (payload.totalPlayers ?? 0) > 0) {
            setLiveStats({
              avgScore: payload.avgScore,
              totalPlayers: payload.totalPlayers ?? 0,
              percentile: payload.percentile ?? null,
              histogramBuckets: isDailyHistogram(payload.histogramBuckets) ? payload.histogramBuckets : null,
            });
          } else {
            setLiveStats(null);
          }
        },
      )
      .catch(() => {
        if (!cancelled) setLiveStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [today, todayRun]);

  const puzzle = useMemo(() => buildDailyPuzzle(SPECIES_CATALOG, today, "daily"), [today]);

  useEffect(() => {
    if (!todayRun) return;
    let cancelled = false;
    void fetchSpeciesStats(puzzle.rounds.map((round) => round.speciesId)).then((rows) => {
      if (!cancelled) setSpeciesStats(rows);
    });
    return () => {
      cancelled = true;
    };
  }, [puzzle, todayRun]);

  const storyRounds = useMemo(
    () =>
      selectDailyFieldStories(SPECIES_CATALOG, today).map((species, index) => ({
        index,
        speciesId: species.id,
      })),
    [today],
  );
  const streak = visibleStreak(stats.streak, today);
  const mastery = overallMasteryPercent(SPECIES_CATALOG, atlas);
  const rank = rankForProgress(atlas.length, mastery);
  const progress = rankProgress(atlas.length, mastery);
  const rankLevel = NATURALIST_LEVEL[rank.id] ?? 1;
  const scoreRank = todayRun ? rankForScore(todayRun.totalScore) : null;
  const realms = realmMastery(SPECIES_CATALOG, atlas);
  const avgMastery = Math.round(realms.reduce((sum, row) => sum + row.percent, 0) / realms.length);
  const puzzleNumber = puzzleNumberForDate(today);
  const discoveredToday = atlas.filter((entry) => entry.discoveredAt.slice(0, 10) === today).length;
  const tiles = [
    streak > 0 ? { label: "STREAK", value: String(streak), tone: "brass" as const, hint: "Streak" } : null,
    todayRun ? { label: "SCORE", value: String(todayRun.totalScore), tone: "sage" as const, hint: "Score" } : null,
    liveStats
      ? { label: "AVG", value: String(liveStats.avgScore), tone: "brass" as const, hint: "Global average" }
      : stats.bestDailyScore > 0
        ? { label: "BEST", value: String(stats.bestDailyScore), tone: "brass" as const, hint: "Best daily" }
        : null,
    stats.totalPerfects > 0 ? { label: "PERFECTS", value: String(stats.totalPerfects), tone: "sage" as const, hint: "Perfects" } : null,
    atlas.length > 0 && !(streak > 0 || todayRun || stats.bestDailyScore > 0 || stats.totalPerfects > 0)
      ? { label: "SPECIES", value: String(atlas.length), tone: "sage" as const, hint: "Species found" }
      : null,
  ].filter((tile): tile is { label: string; value: string; tone: "brass" | "sage"; hint: string } => Boolean(tile));
  const hasFieldStats = tiles.length > 0;
  const showRank = atlas.length > 0 || Boolean(todayRun) || stats.totalRuns > 0;
  const notes = todayFieldNotes({
    today,
    streak,
    lastCompletedDate: stats.streak.lastCompletedDate,
    todayScore: todayRun?.totalScore ?? null,
    todayPerfects: todayRun?.perfects ?? 0,
    scoreRankTitle: scoreRank?.title ?? null,
    discoveredToday,
    rankTitle: rank.title,
  });
  const statsBySpecies = new Map((todayRun ? speciesStats : []).map((row) => [row.speciesId, row]));

  return (
    <AppShell>
      <div className="ds-stack">
        <section className="home-hero" data-testid="home-daily-hero" aria-labelledby="home-daily-title">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p className="ds-kicker">Daily #{puzzleNumber} · Living Earth</p>
            <p className="font-serif text-sm text-[var(--ink-primary)]">{formatDisplayDate(today)}</p>
          </div>

          <div className="home-hero-main">
            <div className="home-hero-globe">
              <GlobeErrorBoundary>
                <LazyHeroGlobe className="h-full w-full" />
              </GlobeErrorBoundary>
            </div>
            <div className="min-w-0">
              <h1 id="home-daily-title" className="ds-title">
                Today&apos;s Daily 5
              </h1>
              <p className="ds-copy mt-1">Drop five pins on the bare planet, then learn why each species lives there.</p>
            </div>
          </div>

          {liveStats ? (
            <div className="home-community" data-testid="home-live-stats">
              <p className="home-community-count">
                <span className="tnum">{liveStats.totalPlayers.toLocaleString("en-US")}</span> naturalists so far today
              </p>
              {histogramHasSample(liveStats.histogramBuckets) ? (
                <HomeDistributionChart
                  buckets={liveStats.histogramBuckets!}
                  score={todayRun?.totalScore ?? null}
                  avgScore={liveStats.avgScore}
                />
              ) : null}
            </div>
          ) : null}

          {hasFieldStats ? (
            <Link href="/profile" className="ds-progress home-stats" data-count={tiles.length}>
              {tiles.map((tile) => (
                <StatTile key={tile.label} label={tile.label} value={tile.value} tone={tile.tone} hint={tile.hint} />
              ))}
            </Link>
          ) : (
            <p className="home-guest-invite" data-testid="home-guest-progress">
              No field log yet. Today&apos;s five pins start your streak, score, and atlas.
            </p>
          )}

          {liveStats && todayRun && liveStats.percentile != null ? (
            <p className="home-percentile">
              Better than <span className="tnum">{liveStats.percentile}%</span> of naturalists today
              {scoreRank ? ` · ${scoreRank.title}` : ""}
            </p>
          ) : scoreRank ? (
            <p className="home-percentile">Today&apos;s rank: {scoreRank.title}</p>
          ) : null}

          <div className="home-hero-actions">
            {todayRun ? (
              <>
                <Link href="/play/daily" onPointerEnter={warmPlay} onTouchStart={warmPlay} className="ds-btn-primary">
                  View Summary
                </Link>
                <Link href="/play/daily?mode=endless" className="ds-btn-ghost">
                  Practice
                </Link>
              </>
            ) : (
              <Link href="/play/daily" onPointerEnter={warmPlay} onTouchStart={warmPlay} className="ds-btn-primary">
                Play Today&apos;s 5 →
              </Link>
            )}
            <button type="button" onClick={() => setPriorOpen(true)} className="ds-btn-ghost">
              Prior Days
            </button>
            <button type="button" onClick={() => setGuideOpen(true)} className="ds-btn-ghost">
              Field Guide
            </button>
          </div>

          {todayRun ? (
            <section className="home-species-perf" data-testid="home-species-performance" aria-labelledby="home-species-perf-heading">
              <h2 id="home-species-perf-heading">Today&apos;s Species Performance</h2>
              <ol>
                {puzzle.rounds.map((round) => {
                  const guess = todayRun.guesses[round.index];
                  const species = getSpecies(round.speciesId);
                  const community = statsBySpecies.get(round.speciesId);
                  const communityCopy = atlasChipForStats(community);
                  return (
                    <li key={round.speciesId}>
                      <div className="home-species-perf-row">
                        <strong>
                          {round.index + 1}: {species.commonName}
                        </strong>
                        <span className="tnum">{guess ? guess.percent : "—"}</span>
                      </div>
                      {communityCopy || (community?.ready && community.avgDistanceKm != null) ? (
                        <span className="home-species-perf-community">
                          {communityCopy ?? ""}
                          {community?.ready && community.avgDistanceKm != null
                            ? `${communityCopy ? " · " : ""}Community avg miss ${community.avgDistanceKm.toLocaleString("en-US")} km`
                            : ""}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}

          {notes.length > 0 ? (
            <section className="home-notes" data-testid="home-today-notes" aria-labelledby="home-today-notes-heading">
              <div className="home-notes-head">
                <h2 id="home-today-notes-heading">Field notes earned today</h2>
                <Link href="/profile" className="ds-row-cta">
                  Open profile →
                </Link>
              </div>
              {notes.map((note) => (
                <article key={note.id} className="home-note" data-tone={note.tone}>
                  <span className="home-note-mark" aria-hidden="true">
                    {note.title.slice(0, 1)}
                  </span>
                  <div>
                    <p className="home-note-title">{note.title}</p>
                    <p className="home-note-copy">{note.copy}</p>
                  </div>
                </article>
              ))}
            </section>
          ) : null}

          {showRank ? (
            <>
              <Link href="/profile" className="home-level" data-testid="home-rank-strip">
                <span>{displayName}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Rank <span className="tnum">{rankLevel}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{rank.title}</span>
                <span aria-hidden="true">·</span>
                <span className="tnum">{atlas.length} species</span>
              </Link>
              <Link href="/profile" className="home-rank" data-testid="home-rank-card">
                <span className="home-rank-mark" aria-hidden="true">
                  {rank.title.slice(0, 1)}
                </span>
                <span className="min-w-0">
                  <span className="home-rank-title">
                    {rank.title}
                    {progress.next ? (
                      <span className="tnum">
                        {" "}
                        · {progress.percent}% to {progress.next.title}
                      </span>
                    ) : (
                      <span> · Field log complete</span>
                    )}
                  </span>
                  <span className="home-rank-copy">{rankFieldCopy(rank.id)}</span>
                </span>
              </Link>
            </>
          ) : null}
        </section>

        <section className="ds-section" aria-labelledby="home-slate-heading">
          <div className="ds-section-head">
            <h2 id="home-slate-heading">Today&apos;s other expeditions</h2>
            <Link href="/play" className="ds-btn-ghost home-slate-link">
              Field Slate
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <Link href="/deep-time" className="deep-time-home-card" data-testid="home-deep-time-card">
              <img src="/deep-time/globes/76ma.png" alt="" width={72} height={72} />
              <span className="min-w-0 flex-1">
                <span className="ds-kicker">Deep Time · New</span>
                <span className="deep-time-home-title">Lost Worlds</span>
                <span className="mt-0.5 block text-sm leading-snug text-[var(--ink-secondary)]">
                  Place 5 extinct species on the Earth of their time.
                </span>
              </span>
              <span className="whitespace-nowrap text-sm font-semibold text-[var(--accent-brass)]">
                {deepTimeDone ? "Review →" : "Play →"}
              </span>
            </Link>
            <ModeRow
              href="/connections"
              kicker="Daily grid"
              title="BioConnections"
              detail="Sort nine species into three nature groups."
              cta={dailyModeCta(parsedModeStatus.connections, "Play today’s grid →", "Continue today’s grid →", "Review today’s grid →")}
            />
            <ModeRow
              href="/cousins"
              kicker="3D face-off"
              title="Relatives or Lookalikes?"
              detail="Call close family or distant lookalikes."
              cta={dailyModeCta(parsedModeStatus.cousins, "Play face-off →", "Continue face-off →", "Review face-off →")}
            />
            <ModeRow
              href="/transect"
              kicker="Vertical transect"
              title="Depth to peaks"
              detail="Place five species from abyss to alpine."
              cta={dailyModeCta(parsedModeStatus.transect, "Play Transect →", "Continue Transect →", "Review Transect →")}
              testId="home-transect-card"
            />
            <ModeRow
              href="/birds"
              kicker="Birds mode"
              title="Birdsong"
              detail="Identify five birds by song, specimen, and range."
              cta="Play birds →"
            />
            <ModeRow
              href="/play/daily?mode=endless"
              kicker="Practice"
              title="Endless Field Run"
              detail="Keep reading climate, elevation, and coastlines."
              cta="Start Run →"
            />
            <ModeRow
              href="/profile"
              kicker="Naturalist rank"
              title={rank.title}
              detail={`${atlas.length} species · ${avgMastery}% realm mastery`}
              cta="Open profile →"
            />
          </div>
        </section>

        <Link href="/why" className="ds-row" data-testid="home-why-invite" data-cta-route="/why">
          <span className="ds-row-copy">
            <span className="ds-row-title">Why does life live where it does?</span>
            <span className="ds-row-detail">Islands, ranges, and the living puzzle of Earth.</span>
          </span>
          <span aria-hidden="true" className="ds-row-cta">
            Read why →
          </span>
        </Link>

        <FieldStories rounds={storyRounds} todayRun={todayRun} />
        <HomePathsCard />
        <PracticePacksSection />
      </div>
      <PriorDaysModal open={priorOpen} onClose={() => setPriorOpen(false)} />
      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </AppShell>
  );
}

function ModeRow({
  href,
  kicker,
  title,
  detail,
  cta,
  testId,
}: {
  href: string;
  kicker: string;
  title: string;
  detail: string;
  cta: string;
  testId?: string;
}) {
  return (
    <Link href={href} className="ds-row" data-testid={testId} data-cta-route={href}>
      <span className="ds-row-copy">
        <span className="ds-kicker">{kicker}</span>
        <span className="ds-row-title">{title}</span>
        <span className="ds-row-detail">{detail}</span>
      </span>
      <span className="ds-row-cta">{cta}</span>
    </Link>
  );
}

function StatTile({
  label,
  value,
  tone = "brass",
  hint,
}: {
  label: string;
  value: string;
  tone?: "brass" | "sage";
  hint?: string;
}) {
  return (
    <div className="ds-stat" aria-label={hint ? `${hint}: ${value}` : undefined}>
      <p className="ds-stat-value" data-tone={tone}>
        {value}
      </p>
      <p className="ds-stat-label">{label}</p>
    </div>
  );
}
