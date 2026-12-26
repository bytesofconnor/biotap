"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DualSpecimenStage } from "@/components/cousins/DualSpecimenStage";
import { CousinsScorecard } from "@/components/cousins/CousinsScorecard";
import { getSpecies } from "@/data";
import {
  COUSINS_DAILY_SIZE,
  COUSINS_STORAGE_KEY,
  buildCousinsDaily,
  buildCousinsPractice,
  cousinsPairById,
  cousinsPuzzleNumber,
  findCousinsDailyRun,
  readCousinsRuns,
  scoreCousinsGuesses,
  writeCousinsRun,
  type CousinsAnswer,
  type CousinsGuess,
  type CousinsPair,
  type CousinsRun,
} from "@/domain/cousinsOrTwins";
import { todayIso } from "@/domain/daily";
import { persistModeRunRemote } from "@/lib/convexModeRuns";

type Phase = "play" | "reveal" | "score";

const EMPTY_RUNS: CousinsRun[] = [];
let cachedRaw: string | null = null;
let cachedRuns: CousinsRun[] = EMPTY_RUNS;
const listeners = new Set<() => void>();

function emitCousinsStore() {
  cachedRaw = null;
  for (const listener of listeners) listener();
}

function subscribeCousinsStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCousinsStore(): CousinsRun[] {
  if (typeof window === "undefined") return EMPTY_RUNS;
  const raw = window.localStorage.getItem(COUSINS_STORAGE_KEY);
  if (raw === cachedRaw) return cachedRuns;
  cachedRaw = raw;
  cachedRuns = readCousinsRuns(window.localStorage);
  return cachedRuns;
}

function subscribeClient() {
  return () => undefined;
}

function clientReadySnapshot() {
  return true;
}

function serverReadySnapshot() {
  return false;
}

export function CousinsGame() {
  const today = todayIso();
  const puzzleNumber = cousinsPuzzleNumber(today);
  const dailyPairs = useMemo(() => buildCousinsDaily(today), [today]);
  const clientReady = useSyncExternalStore(subscribeClient, clientReadySnapshot, serverReadySnapshot);
  const storedRuns = useSyncExternalStore(subscribeCousinsStore, readCousinsStore, () => EMPTY_RUNS);
  const storedDaily = findCousinsDailyRun(storedRuns, today);

  const [practiceSeed, setPracticeSeed] = useState<string | null>(null);
  const [practicePairs, setPracticePairs] = useState<CousinsPair[] | null>(null);
  const [index, setIndex] = useState(0);
  const [guesses, setGuesses] = useState<CousinsGuess[]>([]);
  const [phase, setPhase] = useState<Phase>("play");
  const [lastChoice, setLastChoice] = useState<CousinsAnswer | null>(null);
  const revealRef = useRef<HTMLElement | null>(null);

  const practice = Boolean(practiceSeed);
  const restoredDaily =
    !practice && storedDaily && storedDaily.guesses.length >= COUSINS_DAILY_SIZE ? storedDaily : null;
  const pairs = practicePairs ?? dailyPairs;
  const activeGuesses = restoredDaily && phase === "play" && guesses.length === 0 ? restoredDaily.guesses : guesses;
  const activePhase: Phase = restoredDaily && guesses.length === 0 && !practice ? "score" : phase;

  useEffect(() => {
    if (activePhase === "reveal") {
      revealRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    if (activePhase === "score") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [activePhase, index]);
  const pair = pairs[index] ?? pairs[0];
  const left = pair ? getSpecies(pair.leftId) : null;
  const right = pair ? getSpecies(pair.rightId) : null;
  const roundCount = COUSINS_DAILY_SIZE;
  const currentGuess = activeGuesses[index];
  const scorePairs =
    restoredDaily && activePhase === "score"
      ? restoredDaily.pairIds
          .map((id) => cousinsPairById(id))
          .filter((row): row is CousinsPair => Boolean(row))
      : pairs;

  const startPractice = () => {
    const seed = `${today}-${Date.now()}`;
    setPracticeSeed(seed);
    setPracticePairs(buildCousinsPractice(seed).slice(0, COUSINS_DAILY_SIZE));
    setIndex(0);
    setGuesses([]);
    setLastChoice(null);
    setPhase("play");
  };

  const choose = (choice: CousinsAnswer) => {
    if (!pair || activePhase !== "play") return;
    const guess: CousinsGuess = {
      pairId: pair.id,
      choice,
      correct: choice === pair.answer,
    };
    setGuesses((rows) => [...rows, guess]);
    setLastChoice(choice);
    setPhase("reveal");
  };

  const nextMatchup = () => {
    const nextIndex = index + 1;
    if (nextIndex >= roundCount) {
      const finalGuesses = guesses;
      const score = scoreCousinsGuesses(finalGuesses);
      if (!practice) {
        const completedAt = new Date().toISOString();
        writeCousinsRun(window.localStorage, {
          date: today,
          puzzleNumber,
          mode: "daily",
          pairIds: pairs.map((row) => row.id),
          guesses: finalGuesses,
          score,
          completedAt,
        });
        emitCousinsStore();
        void persistModeRunRemote({
          mode: "cousins",
          dateKey: today,
          score,
          maxScore: COUSINS_DAILY_SIZE,
          perfectCount: score === COUSINS_DAILY_SIZE ? 1 : 0,
          mistakes: COUSINS_DAILY_SIZE - score,
          detailJson: JSON.stringify({
            pairIds: pairs.map((row) => row.id),
            guesses: finalGuesses.map((guess) => ({ pairId: guess.pairId, correct: guess.correct })),
          }),
          completedAt,
        });
      }
      setPhase("score");
      return;
    }
    setIndex(nextIndex);
    setLastChoice(null);
    setPhase("play");
  };

  if (!clientReady) {
    return <div className="grid min-h-[40vh] place-items-center text-[var(--ink-muted)]">Loading face-off…</div>;
  }

  if (activePhase === "score") {
    return (
      <CousinsScorecard
        puzzleNumber={puzzleNumber}
        score={scoreCousinsGuesses(activeGuesses)}
        guesses={activeGuesses}
        pairs={scorePairs.length > 0 ? scorePairs : pairs}
        practice={practice}
        onPractice={startPractice}
      />
    );
  }

  if (!pair || !left || !right) {
    return <p className="text-[var(--ink-secondary)]">Today&apos;s face-off is unavailable.</p>;
  }

  const nailed = currentGuess?.correct ?? lastChoice === pair.answer;

  return (
    <div className="flex flex-col gap-4" data-testid="cousins-game">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
            {practice ? "PRACTICE" : `DAILY FACE-OFF #${puzzleNumber}`}
          </p>
          <h1 className="font-serif mt-1 text-[1.65rem] leading-tight text-[var(--ink-primary)] md:text-[length:var(--text-2xl)]">Cousins or Twins?</h1>
          <p className="mt-1 hidden max-w-xl text-sm text-[var(--ink-secondary)] sm:block">
            Swivel both animals. Cousins share an ancestor. Twins independently grew a lookalike body.
          </p>
        </div>
        <p data-testid="cousins-progress" className="tnum text-sm text-[var(--ink-secondary)]">
          {index + 1} / {roundCount}
        </p>
      </header>

      <p
        data-testid="cousins-hook"
        className="rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 py-2 text-center font-serif text-base text-[var(--accent-brass)] md:text-lg"
      >
        {pair.hook}
      </p>

      <DualSpecimenStage left={left} right={right} revealed={activePhase === "reveal"} />

      {activePhase === "play" ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="cousins-choice-cousins"
            aria-label="Cousins, shared ancestor"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-2 py-3 text-center text-[13px] font-semibold leading-tight text-[var(--accent-brass)] sm:px-4 sm:text-sm"
            onClick={() => choose("cousins")}
          >
            Cousins · Shared Ancestor
          </button>
          <button
            type="button"
            data-testid="cousins-choice-twins"
            aria-label="Twins, lookalike evolution"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] px-2 py-3 text-center text-[13px] font-semibold leading-tight text-[var(--ink-primary)] sm:px-4 sm:text-sm"
            onClick={() => choose("twins")}
          >
            Twins · Lookalike Evolution
          </button>
        </div>
      ) : (
        <section ref={revealRef} data-testid="cousins-reveal" className="topo-card rounded-[24px] p-4" aria-live="polite">
          <p className={`text-sm font-semibold tracking-[0.08em] ${nailed ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}>
            {nailed ? "NAILED IT" : "FIELD CORRECTION"}
          </p>
          <h2 className="font-serif mt-1 text-2xl text-[var(--ink-primary)]">
            {pair.answer === "cousins" ? "Cousins · Shared Ancestor" : "Twins · Lookalike Evolution"}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">{pair.sharedTrait}</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">{pair.revealStory}</p>
          <p className="mt-2 text-xs tracking-[0.06em] text-[var(--ink-muted)]">{pair.divergenceNote}</p>
          <button
            type="button"
            data-testid="cousins-next"
            aria-label={index + 1 >= roundCount ? "See face-off scorecard" : "Next matchup"}
            className="mt-4 inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408] sm:w-auto"
            onClick={nextMatchup}
          >
            {index + 1 >= roundCount ? "See scorecard" : "Next Matchup →"}
          </button>
        </section>
      )}
    </div>
  );
}
