"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { NextDailyMode } from "@/components/NextDailyMode";
import { ShareArtifactSheet } from "@/components/ShareArtifactSheet";
import { EarthColumn } from "@/components/transect/EarthColumn";
import { TransectSpecimenCard } from "@/components/transect/TransectSpecimenCard";
import styles from "@/components/transect/transect.module.css";
import { getSpecies } from "@/data";
import { isIsoDate, todayIso } from "@/domain/daily";
import {
  TRANSECT_RUN_MAX,
  formatMeters,
  formatTransectDelta,
  formatTransectReadout,
  formatTransectShareText,
  getTransectSpecies,
  scoreTransectRound,
  selectDailyTransect,
  selectPracticeTransect,
  transectScoreTone,
  type TransectGuess,
  type TransectMode,
  type TransectRun,
} from "@/domain/transect";
import { fetchModeDailyStanding, persistModeRunRemote } from "@/lib/convexModeRuns";
import { safeImageSrc } from "@/lib/safeUrl";
import { prefetchSpecimenViewer } from "@/lib/prefetchSpecimenViewer";
import { prefetchSpecimenModel, prefetchUpcomingSpecimenModels } from "@/lib/specimenModelCache";
import { transectResultShareCardPath } from "@/lib/shareCardParams";
import { scrollViewportToTop } from "@/lib/scrollToTop";
import {
  clearPracticeTransect,
  clearTransectProgress,
  readTransectProgress,
  readTransectRun,
  writeTransectProgress,
  writeTransectRun,
} from "@/lib/transectStorage";

type Props = {
  dateParam?: string;
  modeParam?: string;
};

function resolveMode(modeParam?: string): TransectMode {
  return modeParam === "practice" ? "practice" : "daily";
}

function subscribeClient() {
  return () => {};
}

function clientReadySnapshot() {
  return true;
}

function serverReadySnapshot() {
  return false;
}

function matchingSavedRun(date: string, mode: TransectMode, speciesIds: string[]): TransectRun | null {
  const saved = readTransectRun(date, mode);
  if (!saved || saved.guesses.length !== 5) return null;
  if (saved.speciesIds.join() !== speciesIds.join()) return null;
  return saved;
}

function matchingProgress(date: string, mode: TransectMode, speciesIds: string[]) {
  const saved = readTransectProgress();
  if (!saved || saved.date !== date || saved.mode !== mode) return null;
  if (saved.speciesIds.join() !== speciesIds.join()) return null;
  if (saved.guesses.length >= 5) return null;
  return saved;
}

function preloadSpeciesMedia(speciesId: string) {
  const species = getSpecies(speciesId);
  const photo = safeImageSrc(species.media.photoUrl);
  if (photo) {
    const image = new Image();
    image.referrerPolicy = "no-referrer";
    image.src = photo;
  }
  void prefetchSpecimenModel(species.media.model3dUrl)?.catch(() => undefined);
}

export function TransectGame(props: Props) {
  const clientReady = useSyncExternalStore(subscribeClient, clientReadySnapshot, serverReadySnapshot);
  if (!clientReady) {
    return (
      <div className="grid min-h-[60dvh] place-items-center text-[var(--ink-secondary)]" data-testid="transect-loading">
        Loading transect…
      </div>
    );
  }
  return <TransectGameReady {...props} />;
}

function TransectGameReady({ dateParam, modeParam }: Props) {
  const today = todayIso();
  const date = dateParam && isIsoDate(dateParam) ? dateParam : today;
  const mode = resolveMode(modeParam);
  const [practiceSeed, setPracticeSeed] = useState(() => `${date}-practice`);
  const puzzle = useMemo(
    () => (mode === "practice" ? selectPracticeTransect(practiceSeed) : selectDailyTransect(date)),
    [date, mode, practiceSeed],
  );
  const speciesKey = puzzle.rounds.map((round) => round.speciesId).join();
  const speciesIds = puzzle.rounds.map((round) => round.speciesId);
  const restored = matchingSavedRun(date, mode, speciesIds);
  const progress = !restored ? matchingProgress(date, mode, speciesIds) : null;

  const [roundIndex, setRoundIndex] = useState(() => progress?.roundIndex ?? 0);
  const [meters, setMeters] = useState(() => progress?.meters ?? 0);
  const [locked, setLocked] = useState(() => progress?.locked ?? false);
  const [guesses, setGuesses] = useState<TransectGuess[]>(() => restored?.guesses ?? progress?.guesses ?? []);
  const [finishedRun, setFinishedRun] = useState<TransectRun | null>(() => restored);
  const [showSummary, setShowSummary] = useState(() => Boolean(restored));
  const [shareOpen, setShareOpen] = useState(false);
  const [percentileCopy, setPercentileCopy] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState(speciesKey);
  const lockRef = useRef(false);

  if (sessionKey !== speciesKey) {
    const nextRestored = matchingSavedRun(date, mode, speciesIds);
    const nextProgress = !nextRestored ? matchingProgress(date, mode, speciesIds) : null;
    setSessionKey(speciesKey);
    setRoundIndex(nextProgress?.roundIndex ?? 0);
    setMeters(nextProgress?.meters ?? 0);
    setLocked(nextProgress?.locked ?? false);
    setGuesses(nextRestored?.guesses ?? nextProgress?.guesses ?? []);
    setFinishedRun(nextRestored);
    setShowSummary(Boolean(nextRestored));
    setShareOpen(false);
    setPercentileCopy(null);
  }

  const round = puzzle.rounds[roundIndex] ?? puzzle.rounds[0]!;
  const catalog = getSpecies(round.speciesId);
  const transect = getTransectSpecies(round.speciesId);
  const currentGuess = guesses[roundIndex];
  const complete = guesses.length === puzzle.rounds.length;
  const liveMeters = locked && currentGuess ? currentGuess.meters : meters;

  useEffect(() => {
    lockRef.current = locked;
  }, [locked, sessionKey]);

  const persistProgress = (next: {
    guesses: TransectGuess[];
    roundIndex: number;
    meters: number;
    locked: boolean;
  }) => {
    writeTransectProgress({
      date,
      mode,
      speciesIds,
      guesses: next.guesses,
      roundIndex: next.roundIndex,
      meters: next.meters,
      locked: next.locked,
    });
  };

  const lockGuess = () => {
    if (locked || complete || lockRef.current) return;
    lockRef.current = true;
    const scored = scoreTransectRound(meters, round.speciesId);
    const nextGuesses = [...guesses, scored];
    setGuesses(nextGuesses);
    setLocked(true);
    if (nextGuesses.length === puzzle.rounds.length) {
      const run: TransectRun = {
        date,
        mode,
        puzzleNumber: puzzle.puzzleNumber,
        speciesIds: puzzle.rounds.map((item) => item.speciesId),
        guesses: nextGuesses,
        totalScore: nextGuesses.reduce((sum, guess) => sum + guess.score, 0),
        completedAt: new Date().toISOString(),
      };
      writeTransectRun(run);
      setFinishedRun(run);
      if (mode === "daily") {
        void persistModeRunRemote({
          mode: "transect",
          dateKey: date,
          score: run.totalScore,
          maxScore: TRANSECT_RUN_MAX,
          perfectCount: nextGuesses.filter((guess) => guess.score === 100).length,
          mistakes: nextGuesses.filter((guess) => guess.score < 100).length,
          detailJson: JSON.stringify({
            speciesIds: run.speciesIds,
            guesses: nextGuesses.map((guess) => ({ speciesId: guess.speciesId, meters: guess.meters, score: guess.score })),
          }),
          completedAt: run.completedAt,
        });
      }
    } else {
      persistProgress({ guesses: nextGuesses, roundIndex, meters, locked: true });
    }
  };

  const nextRound = () => {
    if (!locked) return;
    if (roundIndex >= puzzle.rounds.length - 1) return;
    const nextIndex = roundIndex + 1;
    scrollViewportToTop();
    setRoundIndex(nextIndex);
    setMeters(0);
    setLocked(false);
    lockRef.current = false;
    persistProgress({ guesses, roundIndex: nextIndex, meters: 0, locked: false });
  };

  const startPractice = () => {
    clearPracticeTransect();
    clearTransectProgress();
    setPracticeSeed(`${Date.now()}`);
    setFinishedRun(null);
    setShowSummary(false);
    setGuesses([]);
    setRoundIndex(0);
    setMeters(0);
    setLocked(false);
    lockRef.current = false;
  };

  useEffect(() => {
    if (complete || finishedRun) return;
    if (guesses.length === 0 && !locked && meters === 0 && roundIndex === 0) return;
    writeTransectProgress({
      date,
      mode,
      speciesIds: speciesKey.split(","),
      guesses,
      roundIndex,
      meters,
      locked,
    });
  }, [complete, date, finishedRun, guesses, locked, meters, mode, roundIndex, speciesKey]);

  useEffect(() => {
    prefetchSpecimenViewer();
    const urls = puzzle.rounds.map((item) => getSpecies(item.speciesId).media.model3dUrl);
    preloadSpeciesMedia(puzzle.rounds[roundIndex]?.speciesId ?? puzzle.rounds[0]!.speciesId);
    prefetchUpcomingSpecimenModels(urls, roundIndex);
    const timer = window.setTimeout(() => {
      for (const upcoming of puzzle.rounds.slice(roundIndex + 1, roundIndex + 3)) {
        preloadSpeciesMedia(upcoming.speciesId);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [puzzle.rounds, roundIndex]);

  useEffect(() => {
    if (!showSummary || mode !== "daily" || !finishedRun) return;
    let cancelled = false;
    void fetchModeDailyStanding("transect", date, finishedRun.totalScore).then((standing) => {
      if (!cancelled) setPercentileCopy(standing.betterThanCopy);
    });
    return () => {
      cancelled = true;
    };
  }, [date, finishedRun, mode, showSummary]);

  const shareRun = () => {
    if (!finishedRun) return;
    setShareOpen(true);
  };

  if (complete && finishedRun && showSummary) {
    return (
      <section className="mx-auto flex w-full min-w-0 max-w-xl flex-col gap-4" data-testid="transect-summary">
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          {mode === "practice" ? "PRACTICE TRANSECT" : `DAILY TRANSECT #${puzzle.puzzleNumber}`}
        </p>
        <h1 className="font-serif text-[length:var(--text-2xl)] text-[var(--ink-primary)]">Earth’s vertical slice</h1>
        <p className="tnum text-4xl text-[var(--accent-emerald)]" data-testid="transect-total">
          {finishedRun.totalScore}/{TRANSECT_RUN_MAX}
        </p>
        {mode === "daily" && percentileCopy ? (
          <p
            data-testid="transect-community-percentile"
            className="inline-flex min-h-9 items-center self-start rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-semibold text-[var(--accent-brass)]"
          >
            {percentileCopy}
          </p>
        ) : null}
        <ol className="grid min-w-0 gap-2">
          {finishedRun.guesses.map((guess, index) => {
            const species = getSpecies(guess.speciesId);
            const entry = getTransectSpecies(guess.speciesId);
            return (
              <li
                key={`${guess.speciesId}-${index}`}
                className="flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-[var(--ink-primary)]">{species.commonName}</p>
                  <p className="truncate text-sm text-[var(--ink-secondary)]">
                    {formatMeters(guess.meters)} · real band {formatMeters(entry.minMeters)} to {formatMeters(entry.maxMeters)}
                  </p>
                </div>
                <p className="tnum shrink-0 text-lg text-[var(--accent-brass)]">{guess.score}/100</p>
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="transect-share"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            onClick={shareRun}
          >
            Share score
          </button>
          <ShareArtifactSheet
            open={shareOpen}
            onClose={() => setShareOpen(false)}
            imageUrl={transectResultShareCardPath({
              puzzleNumber: finishedRun.puzzleNumber,
              practice: mode === "practice",
              score: finishedRun.totalScore,
              maxScore: TRANSECT_RUN_MAX,
              scores: finishedRun.guesses.map((guess) => guess.score),
              hits: finishedRun.guesses.map((guess) => guess.insideBand),
              deltas: finishedRun.guesses.map((guess) => guess.distanceMeters),
              origin: typeof window === "undefined" ? undefined : window.location.origin,
            })}
            filename={`wallacea-transect-${finishedRun.puzzleNumber || "practice"}.png`}
            shareTitle={mode === "practice" ? "Wallacea Transect Practice" : `Wallacea Transect #${finishedRun.puzzleNumber}`}
            shareText={formatTransectShareText(finishedRun, typeof window === "undefined" ? undefined : window.location.origin)}
            heading="Share Transect dispatch"
          />
          {mode === "daily" ? (
            <Link
              href="/transect?mode=practice"
              className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
            >
              Practice
            </Link>
          ) : (
            <button
              type="button"
              data-testid="transect-practice-again"
              className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
              onClick={startPractice}
            >
              New practice run
            </button>
          )}
          <Link href="/" className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm">
            Home
          </Link>
        </div>
        {mode === "daily" ? (
          <NextDailyMode
            href="/profile"
            title="Naturalist profile"
            detail="See today’s field-mode finishes and keep the daily loop going tomorrow."
          />
        ) : null}
      </section>
    );
  }

  return (
    <section
      className="mx-auto -mt-3 flex h-[calc(100dvh-6.5rem)] w-full max-w-6xl flex-col gap-1.5 overflow-hidden md:mt-0 md:h-[calc(100dvh-7.25rem)] md:gap-2"
      data-testid="transect-game"
    >
      <div className="flex shrink-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            {mode === "practice" ? "PRACTICE" : `DAILY #${puzzle.puzzleNumber}`}
          </p>
          <h1 className="font-serif text-[1.35rem] leading-tight text-[var(--ink-primary)] md:text-[length:var(--text-xl)]">
            Vertical Transect
          </h1>
          <ol className="mt-1 flex items-center gap-1.5" data-testid="transect-progress" aria-label={`Round ${roundIndex + 1} of 5`}>
            {puzzle.rounds.map((item, index) => {
              const guess = guesses[index];
              const tone = guess ? transectScoreTone(guess.score) : undefined;
              const state = guess ? "done" : index === roundIndex ? "active" : "todo";
              return (
                <li
                  key={item.speciesId}
                  className={styles.pip}
                  data-state={state}
                  data-tone={tone}
                  aria-hidden="true"
                />
              );
            })}
          </ol>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Link
            href="/transect"
            aria-current={mode === "daily" ? "page" : undefined}
            aria-label="Daily Vertical Transect"
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
              mode === "daily" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "btn-ghost"
            }`}
          >
            Daily
          </Link>
          <Link
            href="/transect?mode=practice"
            aria-current={mode === "practice" ? "page" : undefined}
            aria-label="Practice Vertical Transect"
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
              mode === "practice" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "btn-ghost"
            }`}
          >
            Practice
          </Link>
        </div>
      </div>

      <div className={`${styles.stage} grid min-h-0 grid-cols-[minmax(148px,168px)_minmax(0,1fr)] items-stretch gap-2 overflow-hidden md:grid-cols-[minmax(196px,240px)_minmax(0,1fr)] md:gap-4`}>
        <EarthColumn
          meters={meters}
          onChange={setMeters}
          locked={locked}
          reveal={locked ? transect : null}
          guessMeters={currentGuess?.meters ?? null}
        />
        <TransectSpecimenCard key={catalog.id} species={catalog} habitatClue={transect.habitatClue} />
      </div>

      <div className={`${styles.footerSlot} flex shrink-0 flex-col justify-end gap-1.5`}>
      <p
        className={`${styles.readout} inline-flex min-h-9 max-w-full shrink-0 items-center self-start rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-semibold whitespace-nowrap text-[var(--accent-brass)]`}
        data-testid="transect-readout"
        aria-live="polite"
      >
        {formatTransectReadout(liveMeters)}
      </p>

      {!locked ? (
        <button
          type="button"
          data-testid="transect-lock"
          className="btn-primary inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center rounded-full px-5 text-sm"
          onClick={lockGuess}
        >
          Lock placement
        </button>
      ) : (
        <div className="shrink-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-2.5" data-testid="transect-reveal">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="tnum text-xl text-[var(--accent-emerald)]" data-testid="transect-round-score">
                {currentGuess?.score ?? 0}/100
              </p>
              <p className="text-sm font-semibold whitespace-nowrap text-[var(--accent-brass)]">
                {currentGuess ? formatTransectDelta(currentGuess.distanceMeters, currentGuess.insideBand) : "Spot on!"}
              </p>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Real band {formatMeters(transect.minMeters)} to {formatMeters(transect.maxMeters)}
              </p>
            </div>
            {roundIndex < puzzle.rounds.length - 1 ? (
              <button
                type="button"
                data-testid="transect-next"
                className="btn-primary inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-sm"
                onClick={nextRound}
              >
                Next species →
              </button>
            ) : (
              <button
                type="button"
                data-testid="transect-see-score"
                className="btn-primary inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-sm"
                onClick={() => setShowSummary(true)}
              >
                See score
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            WHY THIS ALTITUDE?
          </p>
          <p className="mt-0.5 text-sm leading-snug text-[var(--ink-primary)]" data-testid="transect-why">
            {transect.whyHere}
          </p>
        </div>
      )}
      </div>
    </section>
  );
}
