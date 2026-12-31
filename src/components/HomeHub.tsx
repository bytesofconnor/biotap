"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { HomePathsCard } from "@/components/paths/HomePathsCard";
import { PracticePacksSection } from "@/components/PracticePacksSection";
import { LazyHeroGlobe } from "@/components/art/LazyHeroGlobe";
import { PriorDaysModal } from "@/components/PriorDaysModal";
import { AppShell } from "@/components/AppShell";
import { FieldStories } from "@/components/FieldStories";
import { SPECIES_CATALOG } from "@/data";
import { selectDailyFieldStories } from "@/domain/stories";
import { overallMasteryPercent, rankForProgress, realmMastery } from "@/domain/atlas";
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
import { flushModeRunRetryQueue } from "@/lib/convexModeRuns";
import { flushAtlasRetryQueue, flushRunRetryQueue } from "@/lib/storage";
import { usePlayerStore } from "@/lib/player-store";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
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
  const scoreRank = todayRun ? rankForScore(todayRun.totalScore) : null;
  const realms = realmMastery(SPECIES_CATALOG, atlas);
  const avgMastery = Math.round(realms.reduce((sum, row) => sum + row.percent, 0) / realms.length);
  const puzzleNumber = puzzleNumberForDate(today);
  const hasFieldStats =
    streak > 0 || Boolean(todayRun) || stats.bestDailyScore > 0 || Boolean(liveStats) || atlas.length > 0;

  return (
    <AppShell>
      <div className="ds-stack">
        <section className="home-hero" data-testid="home-daily-hero" aria-labelledby="home-daily-title">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p className="ds-kicker">Daily #{puzzleNumber} · Living Earth</p>
            <p className="font-serif text-sm text-[var(--ink-secondary)]">{formatDisplayDate(today)}</p>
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
              <p className="ds-copy mt-1">Read the bare planet, drop five pins, and learn why each species lives there.</p>
            </div>
          </div>

          {hasFieldStats ? (
            <>
              <Link href="/profile" className="ds-progress">
                <StatTile label="STREAK" value={ready ? String(streak) : "—"} />
                <StatTile
                  label={scoreRank ? scoreRank.title.toUpperCase() : "SCORE"}
                  value={todayRun ? String(todayRun.totalScore) : "—"}
                  tone="sage"
                />
                {liveStats ? (
                  <StatTile label="GLOBAL AVG" value={String(liveStats.avgScore)} />
                ) : (
                  <StatTile
                    label="BEST DAILY"
                    value={ready && stats.bestDailyScore > 0 ? String(stats.bestDailyScore) : "—"}
                  />
                )}
              </Link>
              {atlas.length > 0 ? (
                <p className="ds-chip w-fit" data-tone="sage">
                  <span>SPECIES FOUND</span>
                  <span className="tnum">{atlas.length}</span>
                </p>
              ) : null}
              {liveStats && todayRun && liveStats.percentile != null && (
                <p className="text-sm text-[var(--accent-emerald)]">
                  Better than {liveStats.percentile}% of naturalists today
                </p>
              )}
              {todayRun ? (
                <div>
                  <p className="mb-2 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">TODAY&apos;S 5 ROUNDS</p>
                  <div className="ds-round-pips">
                    {puzzle.rounds.map((round) => {
                      const guess = todayRun.guesses[round.index];
                      return (
                        <div key={round.speciesId} className="ds-round-pip">
                          <p className="tnum text-base text-[var(--accent-emerald)]">{guess ? guess.percent : "—"}</p>
                          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.02em] text-[var(--ink-muted)]">
                            ROUND {round.index + 1}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </>
          ) : (
            <p className="ds-copy" data-testid="home-guest-progress">
              No scores yet. Play today&apos;s Daily 5 to start a field log.
            </p>
          )}

          <div className="home-hero-actions">
            {todayRun ? (
              <>
                <p className="inline-flex min-h-11 items-center text-sm font-semibold tracking-[0.04em] text-[var(--accent-emerald)]">
                  Completed Today
                </p>
                <Link
                  href="/play/daily"
                  onPointerEnter={warmPlay}
                  onTouchStart={warmPlay}
                  className="ds-btn-primary"
                >
                  View Summary
                </Link>
                <Link href="/play/daily?mode=endless" className="ds-btn-ghost">
                  Practice
                </Link>
              </>
            ) : (
              <Link
                href="/play/daily"
                onPointerEnter={warmPlay}
                onTouchStart={warmPlay}
                className="ds-btn-primary"
              >
                Play Today&apos;s 5 →
              </Link>
            )}
            <button type="button" onClick={() => setPriorOpen(true)} className="ds-btn-quiet">
              Prior Days
            </button>
            <button type="button" onClick={() => setGuideOpen(true)} className="ds-btn-quiet">
              Field Guide
            </button>
          </div>
        </section>

        <section className="ds-section" aria-labelledby="home-slate-heading">
          <div className="ds-section-head">
            <h2 id="home-slate-heading">Today&apos;s other expeditions</h2>
            <Link href="/play" className="ds-btn-quiet">
              Field Slate
            </Link>
          </div>
          <div className="flex flex-col gap-2">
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
              detail={`${atlas.length} species · ${avgMastery}% realm mastery · ${atlas.length} SPECIES FOUND`}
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
}: {
  label: string;
  value: string;
  tone?: "brass" | "sage";
}) {
  return (
    <div className="ds-stat">
      <p className="ds-stat-value" data-tone={tone}>
        {value}
      </p>
      <p className="ds-stat-label">{label}</p>
    </div>
  );
}
