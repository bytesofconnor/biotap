"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DualSpecimenStage } from "@/components/cousins/DualSpecimenStage";
import { CousinsCladogram } from "@/components/cousins/CousinsCladogram";
import { CousinsScorecard } from "@/components/cousins/CousinsScorecard";
import { getSpecies } from "@/data";
import {
  COUSINS_DAILY_SIZE,
  COUSINS_STORAGE_KEY,
  buildCousinsDaily,
  buildCousinsPractice,
  clearCousinsProgress,
  cousinsPairById,
  cousinsPuzzleNumber,
  findCousinsDailyRun,
  readCousinsProgress,
  readCousinsRuns,
  scoreCousinsGuesses,
  writeCousinsProgress,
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
const RULES_KEY = "biotap:v1:cousinsRulesSeen";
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

function matchingProgress(today: string, pairIds: string[]) {
  const progress = readCousinsProgress(window.localStorage);
  if (!progress || progress.date !== today) return null;
  if (progress.pairIds.join() !== pairIds.join()) return null;
  if (progress.guesses.length === 0) return null;
  if (progress.guesses.length >= COUSINS_DAILY_SIZE && progress.phase !== "reveal") return null;
  return progress;
}

function preloadPairModels(pair: CousinsPair | undefined) {
  if (!pair) return;
  for (const id of [pair.leftId, pair.rightId]) {
    const url = getSpecies(id).media.model3dUrl;
    if (url) void fetch(url, { cache: "force-cache" }).catch(() => undefined);
  }
}

export function CousinsGame() {
  const clientReady = useSyncExternalStore(subscribeClient, clientReadySnapshot, serverReadySnapshot);
  if (!clientReady) {
    return (
      <div className="grid min-h-[40vh] place-items-center gap-3 text-[var(--ink-muted)]" data-testid="cousins-loading">
        <div className="h-[min(40vh,268px)] w-full max-w-3xl animate-pulse rounded-[24px] bg-white/8" />
        Loading face-off…
      </div>
    );
  }
  return <CousinsGameReady />;
}

function CousinsGameReady() {
  const today = todayIso();
  const puzzleNumber = cousinsPuzzleNumber(today);
  const dailyPairs = useMemo(() => buildCousinsDaily(today), [today]);
  const storedRuns = useSyncExternalStore(subscribeCousinsStore, readCousinsStore, () => EMPTY_RUNS);
  const storedDaily = findCousinsDailyRun(storedRuns, today);
  const bootProgress = matchingProgress(
    today,
    dailyPairs.map((pair) => pair.id),
  );

  const [practiceSeed, setPracticeSeed] = useState<string | null>(null);
  const [practicePairs, setPracticePairs] = useState<CousinsPair[] | null>(null);
  const [index, setIndex] = useState(() => bootProgress?.index ?? 0);
  const [guesses, setGuesses] = useState<CousinsGuess[]>(() => bootProgress?.guesses ?? []);
  const [phase, setPhase] = useState<Phase>(() => bootProgress?.phase ?? "play");
  const [lastChoice, setLastChoice] = useState<CousinsAnswer | null>(() => bootProgress?.lastChoice ?? null);
  const [rulesOpen, setRulesOpen] = useState(() => window.localStorage.getItem(RULES_KEY) !== "1");
  const revealRef = useRef<HTMLElement | null>(null);
  const choiceLock = useRef(false);
  const nextLock = useRef(false);
  const chooseRef = useRef<(choice: CousinsAnswer) => void>(() => undefined);
  const nextRef = useRef<() => void>(() => undefined);

  const practice = Boolean(practiceSeed);
  const restoredDaily =
    !practice && storedDaily && storedDaily.guesses.length >= COUSINS_DAILY_SIZE ? storedDaily : null;
  const pairs = practicePairs ?? dailyPairs;
  const activeGuesses = restoredDaily && phase === "play" && guesses.length === 0 ? restoredDaily.guesses : guesses;
  const activePhase: Phase = restoredDaily && guesses.length === 0 && !practice ? "score" : phase;

  useEffect(() => {
    if (practice || restoredDaily || activePhase === "score") return;
    if (guesses.length === 0 && phase === "play") return;
    writeCousinsProgress(window.localStorage, {
      date: today,
      pairIds: dailyPairs.map((pair) => pair.id),
      guesses,
      index,
      phase: phase === "reveal" ? "reveal" : "play",
      lastChoice,
    });
  }, [activePhase, dailyPairs, guesses, index, lastChoice, phase, practice, restoredDaily, today]);

  useEffect(() => {
    choiceLock.current = false;
    nextLock.current = false;
  }, [index, phase]);

  useEffect(() => {
    if (activePhase === "reveal") {
      revealRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
    }
    if (activePhase === "score") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [activePhase, index]);

  useEffect(() => {
    const timer = window.setTimeout(() => preloadPairModels(pairs[index + 1]), 700);
    return () => window.clearTimeout(timer);
  }, [index, pairs]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (document.querySelector("[data-testid='cousins-inspect-sheet']")) return;
      if (activePhase === "play") {
        if (event.key === "1") {
          event.preventDefault();
          chooseRef.current("cousins");
        }
        if (event.key === "2") {
          event.preventDefault();
          chooseRef.current("twins");
        }
      }
      if (activePhase === "reveal" && event.key === "Enter") {
        event.preventDefault();
        nextRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activePhase]);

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
    if (!pair || activePhase !== "play" || choiceLock.current) return;
    choiceLock.current = true;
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
    if (nextLock.current) return;
    nextLock.current = true;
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
        clearCousinsProgress(window.localStorage);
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

  useEffect(() => {
    chooseRef.current = choose;
    nextRef.current = nextMatchup;
  });

  const closeRules = () => {
    setRulesOpen(false);
    window.localStorage.setItem(RULES_KEY, "1");
  };

  useEffect(() => {
    if (!rulesOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setRulesOpen(false);
      window.localStorage.setItem(RULES_KEY, "1");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rulesOpen]);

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
  const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="cousins-page mx-auto flex w-full max-w-3xl flex-col gap-3" data-testid="cousins-game">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
            {practice ? "PRACTICE" : `DAILY FACE-OFF #${puzzleNumber}`}
          </p>
          <div className="relative mt-1 flex items-center gap-2">
            <h1 className="font-serif text-[1.4rem] leading-tight text-[var(--ink-primary)] md:text-[length:var(--text-2xl)]">
              Cousins or Twins?
            </h1>
            <button
              type="button"
              data-testid="cousins-rules"
              aria-expanded={rulesOpen}
              aria-controls="cousins-rules-copy"
              aria-label="How Cousins or Twins works"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-sm text-[var(--ink-secondary)]"
              onClick={() => (rulesOpen ? closeRules() : setRulesOpen(true))}
            >
              ?
            </button>
            {rulesOpen ? (
              <p
                id="cousins-rules-copy"
                data-testid="cousins-rules-copy"
                className="absolute left-0 top-full z-20 mt-1 w-[min(18.5rem,calc(100vw-2.5rem))] rounded-2xl border border-white/15 bg-[#122018] px-3 py-2 text-sm text-[var(--ink-secondary)] shadow-lg"
              >
                Cousins = close relatives · Twins = unrelated lookalikes
              </p>
            ) : null}
          </div>
          <p className="mt-1 hidden max-w-xl text-sm text-[var(--ink-secondary)] sm:block">
            Swivel both animals. Cousins share an ancestor. Twins independently grew a lookalike body.
          </p>
        </div>
        <div data-testid="cousins-progress" className="flex shrink-0 flex-col items-end gap-1 pt-1">
          <ol className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: roundCount }, (_, pip) => {
              const guess = activeGuesses[pip];
              const state = guess ? (guess.correct ? "right" : "wrong") : pip === index ? "active" : "todo";
              return <li key={pip} className="cousins-pip" data-state={state} />;
            })}
          </ol>
          <span className="tnum text-sm text-[var(--ink-secondary)]">
            {index + 1} / {roundCount}
          </span>
        </div>
      </header>

      <p data-testid="cousins-hook" className="px-1 text-center font-serif text-[1.05rem] italic leading-snug text-[var(--ink-secondary)] md:text-lg">
        {pair.hook}
      </p>

      <div className={index % 2 === 0 ? "cousins-slide" : "cousins-slide-alt"}>
        <DualSpecimenStage left={left} right={right} revealed={activePhase === "reveal"} roundIndex={index} />
      </div>

      {activePhase === "play" ? (
        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="cousins-choice-cousins"
            aria-label="Cousins, shared ancestor"
            className="cousins-choice inline-flex h-[3.75rem] min-h-12 cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] px-2 text-center text-[var(--ink-primary)]"
            onClick={() => choose("cousins")}
          >
            <span className="text-sm font-semibold leading-none">Cousins</span>
            <span className="mt-1 text-[11px] font-medium leading-none text-[var(--ink-secondary)]">Shared ancestor</span>
          </button>
          <button
            type="button"
            data-testid="cousins-choice-twins"
            aria-label="Twins, lookalike evolution"
            className="cousins-choice inline-flex h-[3.75rem] min-h-12 cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] px-2 text-center text-[var(--ink-primary)]"
            onClick={() => choose("twins")}
          >
            <span className="text-sm font-semibold leading-none">Twins</span>
            <span className="mt-1 text-[11px] font-medium leading-none text-[var(--ink-secondary)]">Lookalike evolution</span>
          </button>
        </div>
      ) : (
        <section
          ref={revealRef}
          data-testid="cousins-reveal"
          className={`topo-card rounded-[24px] p-3 ${nailed ? "cousins-call-right" : "cousins-call-wrong"}`}
          aria-live="polite"
        >
          <p className={`text-sm font-semibold tracking-[0.08em] ${nailed ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}>
            {nailed ? "NAILED IT" : "FIELD CORRECTION"}
          </p>
          <h2 className="font-serif mt-1 text-2xl text-[var(--ink-primary)]">
            {pair.answer === "cousins" ? "Cousins · Shared ancestor" : "Twins · Lookalike evolution"}
          </h2>
          <CousinsCladogram answer={pair.answer} animate={!reducedMotion} />
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <p className="min-w-0">
              <span className="block truncate font-medium text-[var(--ink-primary)]">{left.commonName}</span>
              <span className="block text-xs leading-snug text-[var(--ink-secondary)]">
                {left.taxon} · {left.fieldNote.order}
              </span>
            </p>
            <p className="min-w-0 text-right">
              <span className="block truncate font-medium text-[var(--ink-primary)]">{right.commonName}</span>
              <span className="block text-xs leading-snug text-[var(--ink-secondary)]">
                {right.taxon} · {right.fieldNote.order}
              </span>
            </p>
          </div>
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
