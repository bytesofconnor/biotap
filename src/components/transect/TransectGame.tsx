"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { useFieldToast } from "@/components/field/fieldToast";
import { NextDailyMode } from "@/components/NextDailyMode";
import { EarthColumn } from "@/components/transect/EarthColumn";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { getSpecies } from "@/data";
import { isIsoDate, todayIso } from "@/domain/daily";
import {
  TRANSECT_MAX_METERS,
  TRANSECT_MIN_METERS,
  TRANSECT_RUN_MAX,
  formatMeters,
  formatTransectReadout,
  formatTransectShareText,
  getTransectSpecies,
  scoreTransectRound,
  selectDailyTransect,
  selectPracticeTransect,
  type TransectGuess,
  type TransectMode,
  type TransectRun,
} from "@/domain/transect";
import { fetchModeDailyStanding, persistModeRunRemote } from "@/lib/convexModeRuns";
import { sharePlainText } from "@/lib/shareText";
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
  const { showToast } = useFieldToast();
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
  const [shareState, setShareState] = useState<"idle" | "copied" | "shared">("idle");
  const [show3d, setShow3d] = useState(false);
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
    setShareState("idle");
    setShow3d(false);
    setPercentileCopy(null);
  }

  const round = puzzle.rounds[roundIndex] ?? puzzle.rounds[0]!;
  const catalog = getSpecies(round.speciesId);
  const transect = getTransectSpecies(round.speciesId);
  const currentGuess = guesses[roundIndex];
  const totalScore = guesses.reduce((sum, guess) => sum + guess.score, 0);
  const complete = guesses.length === puzzle.rounds.length;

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
    setRoundIndex(nextIndex);
    setMeters(0);
    setLocked(false);
    setShow3d(false);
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
    setShow3d(false);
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
    if (!showSummary || mode !== "daily" || !finishedRun) return;
    let cancelled = false;
    void fetchModeDailyStanding("transect", date, finishedRun.totalScore).then((standing) => {
      if (!cancelled) setPercentileCopy(standing.betterThanCopy);
    });
    return () => {
      cancelled = true;
    };
  }, [date, finishedRun, mode, showSummary]);

  const shareRun = async () => {
    const run = finishedRun;
    if (!run) return;
    const text = formatTransectShareText(run, window.location.origin);
    const outcome = await sharePlainText(text);
    if (outcome === "copied") {
      setShareState("copied");
      showToast({ message: "Results copied", tone: "copy" });
    }
    if (outcome === "shared") {
      setShareState("shared");
      showToast({ message: "Results shared", tone: "success" });
    }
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
          <FieldActionButton
            data-testid="transect-share"
            idleLabel={shareState === "copied" ? "Copied share text" : shareState === "shared" ? "Shared" : "Share score"}
            pendingLabel="Sharing…"
            successLabel={shareState === "shared" ? "Shared" : "Copied share text"}
            onAction={shareRun}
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
    <section className="mx-auto -mt-2 flex w-full max-w-5xl flex-col gap-2 md:mt-0 md:gap-4" data-testid="transect-game">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
            {mode === "practice" ? "PRACTICE" : `DAILY #${puzzle.puzzleNumber}`} · ROUND {roundIndex + 1}/5
          </p>
          <div className="flex shrink-0 gap-1.5">
            <Link
              href="/transect"
              className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
                mode === "daily" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "btn-ghost"
              }`}
            >
              Daily
            </Link>
            <Link
              href="/transect?mode=practice"
              className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
                mode === "practice" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "btn-ghost"
              }`}
            >
              Practice
            </Link>
          </div>
        </div>
        <h1 className="font-serif text-[length:var(--text-xl)] leading-tight text-[var(--ink-primary)] md:text-[length:var(--text-2xl)]">
          Vertical Transect
        </h1>
      </div>

      <div className="grid gap-2 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:items-start md:gap-4">
        <article className="topo-card overflow-hidden rounded-[24px] p-2.5 md:p-3" data-testid="transect-species-card">
          <div className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-3 md:grid-cols-1">
            <div className="relative h-[76px] w-[76px] overflow-hidden rounded-2xl bg-black/30 md:h-[168px] md:w-full">
              {show3d && catalog.media.model3dUrl ? (
                <LazySpecimenViewer3D
                  speciesId={catalog.id}
                  modelUrl={catalog.media.model3dUrl}
                  photoUrl={catalog.media.photoUrl}
                  commonName={catalog.commonName}
                  enabled
                  inspect={false}
                  onInspect={() => undefined}
                  hideInspectBadge
                  fill
                  pageScroll
                />
              ) : (
                <SpecimenPhoto
                  speciesId={catalog.id}
                  src={catalog.media.photoUrl}
                  alt={catalog.commonName}
                  variant="plate"
                  className="h-full w-full"
                />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-lg leading-tight text-[var(--ink-primary)] md:text-xl" data-testid="transect-species-name">
                {catalog.commonName}
              </h2>
              <p className="mt-1 text-sm leading-snug text-[var(--ink-secondary)]" data-testid="transect-clue">
                {transect.habitatClue}
              </p>
              {catalog.media.model3dUrl ? (
                <button
                  type="button"
                  data-testid="transect-toggle-3d"
                  className="btn-ghost mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm"
                  onClick={() => setShow3d((value) => !value)}
                >
                  {show3d ? "Show photo" : "Show 3D"}
                </button>
              ) : null}
            </div>
          </div>
        </article>

        <div className="flex min-w-0 flex-col gap-2 md:gap-3">
          <p
            className="inline-flex min-h-9 max-w-full items-center self-start rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-semibold whitespace-nowrap text-[var(--accent-brass)] md:min-h-11 md:px-4"
            data-testid="transect-readout"
          >
            {formatTransectReadout(locked && currentGuess ? currentGuess.meters : meters)}
          </p>

          <EarthColumn
            meters={meters}
            onChange={setMeters}
            locked={locked}
            reveal={locked ? transect : null}
            guessMeters={currentGuess?.meters ?? null}
          />

          <div className="flex flex-col gap-2">
            {!locked ? (
              <label className="flex flex-col gap-1 text-sm text-[var(--ink-secondary)]">
                <span>Tap, drag, or slide to place</span>
                <input
                  type="range"
                  min={TRANSECT_MIN_METERS}
                  max={TRANSECT_MAX_METERS}
                  step={10}
                  value={meters}
                  aria-label="Altitude and depth slider"
                  data-testid="transect-slider"
                  className="h-11 w-full cursor-pointer accent-[#e5b35c]"
                  onChange={(event) => setMeters(Number(event.target.value))}
                />
              </label>
            ) : null}

            {!locked ? (
              <button
                type="button"
                data-testid="transect-lock"
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-sm"
                onClick={lockGuess}
              >
                Lock placement
              </button>
            ) : (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3" data-testid="transect-reveal">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="tnum text-2xl text-[var(--accent-emerald)]" data-testid="transect-round-score">
                      {currentGuess?.score ?? 0}/100
                    </p>
                    <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                      Real band {formatMeters(transect.minMeters)} to {formatMeters(transect.maxMeters)}
                    </p>
                  </div>
                  {roundIndex < puzzle.rounds.length - 1 ? (
                    <button
                      type="button"
                      data-testid="transect-next"
                      className="btn-primary inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-4 text-sm"
                      onClick={nextRound}
                    >
                      Next species
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="transect-see-score"
                      className="btn-primary inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-4 text-sm"
                      onClick={() => setShowSummary(true)}
                    >
                      See score
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm leading-snug text-[var(--ink-primary)]" data-testid="transect-why">
                  {transect.whyHere}
                </p>
              </div>
            )}
            <p className="text-sm text-[var(--ink-muted)]">Run score {totalScore}/{TRANSECT_RUN_MAX}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
