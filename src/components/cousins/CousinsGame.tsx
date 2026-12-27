"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DualSpecimenStage } from "@/components/cousins/DualSpecimenStage";
import { CousinsCladogram } from "@/components/cousins/CousinsCladogram";
import { CousinsFullTree } from "@/components/cousins/CousinsFullTree";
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
import {
  COUSINS_CHOICE_COPY,
  COUSINS_HEADER_COPY,
  COUSINS_MODE_TITLE,
  COUSINS_RULES_COPY,
  glossCousinsCopy,
} from "@/domain/cousinsTaxonomy";
import { persistModeRunRemote } from "@/lib/convexModeRuns";
import { scrollViewportToTop } from "@/lib/scrollToTop";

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
    const species = getSpecies(id);
    const url = species.media.model3dUrl;
    if (url) void fetch(url, { cache: "force-cache" }).catch(() => undefined);
    if (species.media.photoUrl) {
      const image = new Image();
      image.src = species.media.photoUrl;
    }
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
    preloadPairModels(pairs[index]);
    const timer = window.setTimeout(() => preloadPairModels(pairs[index + 1]), 240);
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
      if (event.key === "?" || event.key === "/") {
        event.preventDefault();
        setRulesOpen((open) => !open);
      }
      if (activePhase === "play") {
        if (event.key === "1" || event.key === "c" || event.key === "C" || event.key === "r" || event.key === "R") {
          event.preventDefault();
          chooseRef.current("cousins");
        }
        if (event.key === "2" || event.key === "t" || event.key === "T" || event.key === "l" || event.key === "L") {
          event.preventDefault();
          chooseRef.current("twins");
        }
      }
      if (activePhase === "reveal" && (event.key === "Enter" || event.key === " ")) {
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
    scrollViewportToTop();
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
      <div className="cousins-page mx-auto w-full max-w-3xl overflow-x-hidden">
        <CousinsScorecard
          puzzleNumber={puzzleNumber}
          score={scoreCousinsGuesses(activeGuesses)}
          guesses={activeGuesses}
          pairs={scorePairs.length > 0 ? scorePairs : pairs}
          practice={practice}
          onPractice={startPractice}
        />
      </div>
    );
  }

  if (!pair || !left || !right) {
    return <p className="text-[var(--ink-secondary)]">Today&apos;s face-off is unavailable.</p>;
  }

  const nailed = currentGuess?.correct ?? lastChoice === pair.answer;
  const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="cousins-page mx-auto flex w-full max-w-3xl flex-col gap-3" data-testid="cousins-game">
      <header className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
            {practice ? "PRACTICE" : `DAILY FACE-OFF #${puzzleNumber}`}
          </p>
          <button
            type="button"
            data-testid="cousins-rules"
            aria-expanded={rulesOpen}
            aria-controls="cousins-rules-copy"
            aria-label="How Relatives or Lookalikes works"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-sm text-[var(--ink-secondary)]"
            onClick={() => (rulesOpen ? closeRules() : setRulesOpen(true))}
          >
            ?
          </button>
        </div>
        <div className="flex items-start justify-between gap-3">
          <h1 className="min-w-0 font-serif text-[1.4rem] leading-tight text-[var(--ink-primary)] md:text-[length:var(--text-2xl)]">
            {COUSINS_MODE_TITLE}
          </h1>
          <div data-testid="cousins-progress" className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
            <ol className="flex items-center gap-1.5" aria-label="Face-off progress">
              {Array.from({ length: roundCount }, (_, pip) => {
                const guess = activeGuesses[pip];
                const state = guess ? (guess.correct ? "right" : "wrong") : pip === index ? "active" : "todo";
                const label = guess ? (guess.correct ? "correct" : "missed") : pip === index ? "current" : "upcoming";
                return <li key={pip} className="cousins-pip" data-state={state} aria-label={`Matchup ${pip + 1} ${label}`} />;
              })}
            </ol>
            <span className="tnum text-sm text-[var(--ink-secondary)]">
              {index + 1} / {roundCount}
            </span>
          </div>
        </div>
        {rulesOpen ? (
          <p
            id="cousins-rules-copy"
            data-testid="cousins-rules-copy"
            className="rounded-2xl border border-white/15 bg-[#122018] px-3 py-2 text-sm text-[var(--ink-secondary)]"
          >
            {COUSINS_RULES_COPY}
          </p>
        ) : null}
        <p className="hidden max-w-xl text-sm text-[var(--ink-secondary)] sm:block">{COUSINS_HEADER_COPY}</p>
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
            aria-label={`${COUSINS_CHOICE_COPY.cousins.title}, ${COUSINS_CHOICE_COPY.cousins.subtitle}`}
            className="cousins-choice inline-flex min-h-[4.25rem] cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] px-2 py-2 text-center text-[var(--ink-primary)]"
            onClick={() => choose("cousins")}
          >
            <span className="text-sm font-semibold leading-none">{COUSINS_CHOICE_COPY.cousins.title}</span>
            <span className="mt-1 max-w-full text-[11px] font-medium leading-tight text-[var(--ink-secondary)]">
              {COUSINS_CHOICE_COPY.cousins.subtitle}
            </span>
          </button>
          <button
            type="button"
            data-testid="cousins-choice-twins"
            aria-label={`${COUSINS_CHOICE_COPY.twins.title}, ${COUSINS_CHOICE_COPY.twins.subtitle}`}
            className="cousins-choice inline-flex min-h-[4.25rem] cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05] px-2 py-2 text-center text-[var(--ink-primary)]"
            onClick={() => choose("twins")}
          >
            <span className="text-sm font-semibold leading-none">{COUSINS_CHOICE_COPY.twins.title}</span>
            <span className="mt-1 max-w-full text-[11px] font-medium leading-tight text-[var(--ink-secondary)]">
              {COUSINS_CHOICE_COPY.twins.subtitle}
            </span>
          </button>
        </div>
      ) : (
        <section
          ref={revealRef}
          data-testid="cousins-reveal"
          className={`cousins-reveal-slot topo-card rounded-[24px] p-3 ${nailed ? "cousins-call-right" : "cousins-call-wrong"}`}
          aria-live="polite"
        >
          <p className={`text-sm font-semibold tracking-[0.08em] ${nailed ? "text-[var(--accent-emerald)]" : "text-[var(--accent-brass)]"}`}>
            {nailed ? "NAILED IT" : "FIELD CORRECTION"}
          </p>
          <h2 className="font-serif mt-1 text-[1.35rem] leading-tight text-[var(--ink-primary)] md:text-2xl">
            {pair.answer === "cousins" ? COUSINS_CHOICE_COPY.cousins.reveal : COUSINS_CHOICE_COPY.twins.reveal}
          </h2>
          <CousinsCladogram pair={pair} leftName={left.commonName} rightName={right.commonName} animate={!reducedMotion} />
          <CousinsFullTree key={pair.id} pair={pair} leftName={left.commonName} rightName={right.commonName} />
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm md:text-base">
            <p className="min-w-0">
              <span className="block break-words font-medium text-[var(--ink-primary)]">{left.commonName}</span>
              <span className="block break-words text-xs italic leading-snug text-[var(--ink-secondary)] md:text-sm">{left.binomial}</span>
              <span className="block text-xs leading-snug text-[var(--ink-secondary)] md:text-sm">
                {left.fieldNote.family} · {left.fieldNote.order}
              </span>
            </p>
            <p className="min-w-0 text-right">
              <span className="block break-words font-medium text-[var(--ink-primary)]">{right.commonName}</span>
              <span className="block break-words text-xs italic leading-snug text-[var(--ink-secondary)] md:text-sm">{right.binomial}</span>
              <span className="block text-xs leading-snug text-[var(--ink-secondary)] md:text-sm">
                {right.fieldNote.family} · {right.fieldNote.order}
              </span>
            </p>
          </div>
          <p className="mt-2 text-sm text-[var(--ink-secondary)] md:text-base">{glossCousinsCopy(pair.sharedTrait)}</p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)] md:text-base">{glossCousinsCopy(pair.revealStory)}</p>
          <p className="mt-2 text-xs tracking-[0.06em] text-[var(--ink-muted)]">{pair.divergenceNote}</p>
          <button
            type="button"
            data-testid="cousins-next"
            aria-label={index + 1 >= roundCount ? "See scorecard" : "Next Matchup →"}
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
