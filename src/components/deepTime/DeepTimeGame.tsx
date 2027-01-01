"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LazyDeepTimeGlobe } from "@/components/deepTime/LazyDeepTimeGlobe";
import { deepTimePool, getDeepTimeSpecies } from "@/data/deepTime";
import { isIsoDate, todayIso } from "@/domain/daily";
import {
  DEEP_TIME_MAX_SCORE,
  DEEP_TIME_MULTIPLIERS,
  buildDeepTimeDaily,
  buildDeepTimePractice,
  deepTimeCentroid,
  deepTimePuzzleNumber,
  formatDeepTimeDistance,
  formatDeepTimeEarthLabel,
  formatDeepTimeImageCredit,
  formatDeepTimeShareText,
  oldestYearsBackLabel,
  paleoPoint,
  scoreDeepTimeGuess,
  type DeepTimeGuess,
  type DeepTimePack,
  type DeepTimeSpecies,
} from "@/domain/deepTime";
import { persistDeepTimeRunRemote } from "@/lib/convexDeepTime";
import {
  addFossilShelf,
  clearDeepTimeProgress,
  deepTimeStreak,
  readDeepTimeProgress,
  readDeepTimeRun,
  readFossilShelf,
  writeDeepTimeProgress,
  writeDeepTimeRun,
  writePracticeBest,
} from "@/lib/deepTimeStorage";
import { scrollViewportToTopInstant } from "@/lib/scrollToTop";
import { resolveShareOrigin } from "@/lib/shareText";
import type { LngLat } from "@/domain/types";

type Phase = "specimen" | "guess" | "reveal" | "plates" | "summary";

type Props = {
  dateParam?: string;
  modeParam?: string;
  packParam?: string;
};

function resolvePack(value?: string): DeepTimePack | null {
  if (value === "dinosaurs" || value === "after" || value === "ice" || value === "recent") return value;
  return null;
}

function subscribeClient() {
  return () => {};
}

export function DeepTimeGame(props: Props) {
  const clientReady = useSyncExternalStore(subscribeClient, () => true, () => false);
  if (!clientReady) {
    return (
      <div className="grid min-h-[60dvh] place-items-center text-[var(--ink-secondary)]" data-testid="deep-time-loading">
        Loading Lost Worlds…
      </div>
    );
  }
  return <DeepTimeGameReady {...props} />;
}

function DeepTimeGameReady({ dateParam, modeParam, packParam }: Props) {
  const today = todayIso();
  const date = dateParam && isIsoDate(dateParam) ? dateParam : today;
  const practice = modeParam === "practice";
  const pack = resolvePack(packParam);
  const archive = !practice && date !== today;
  const mode = practice ? "practice" : archive ? "archive" : "daily";
  const pool = useMemo(() => deepTimePool(), []);
  const speciesIds = useMemo(() => {
    if (practice && pack) return buildDeepTimePractice(pack, date, pool);
    return buildDeepTimeDaily(date, pool);
  }, [practice, pack, date, pool]);
  const puzzleNumber = deepTimePuzzleNumber(date);

  const finished = !practice ? readDeepTimeRun(date) : null;
  const restored = finished && finished.speciesIds.join() === speciesIds.join() ? finished : null;
  const progress = !restored ? readDeepTimeProgress() : null;
  const matchingProgress =
    progress && progress.date === date && progress.mode === mode && progress.speciesIds.join() === speciesIds.join()
      ? progress
      : null;

  const [roundIndex, setRoundIndex] = useState(() => matchingProgress?.roundIndex ?? 0);
  const [phase, setPhase] = useState<Phase>(() => {
    if (restored) return "summary";
    if (matchingProgress && matchingProgress.guesses.length > matchingProgress.roundIndex) return "reveal";
    return "specimen";
  });
  const [pin, setPin] = useState<LngLat | null>(null);
  const [guesses, setGuesses] = useState<DeepTimeGuess[]>(() => restored?.guesses ?? matchingProgress?.guesses ?? []);
  const [drift, setDrift] = useState(0);
  const [infoOpen, setInfoOpen] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [shelfCount, setShelfCount] = useState(() => readFossilShelf().length);
  const [newFossils, setNewFossils] = useState(0);
  const liveRef = useRef<HTMLDivElement | null>(null);

  const species = getDeepTimeSpecies(speciesIds[roundIndex] ?? "") ?? null;
  const totalScore = guesses.reduce((sum, guess) => sum + guess.points, 0);
  const multiplier = DEEP_TIME_MULTIPLIERS[roundIndex] ?? 1;

  useEffect(() => {
    if (phase === "summary") return;
    writeDeepTimeProgress({
      date,
      mode,
      pack: pack ?? undefined,
      roundIndex,
      guesses,
      speciesIds,
    });
  }, [date, mode, pack, roundIndex, guesses, speciesIds, phase]);

  useEffect(() => {
    scrollViewportToTopInstant();
  }, [phase, roundIndex]);

  function lockPin() {
    if (!species || !pin) return;
    const scored = scoreDeepTimeGuess(pin, species.sites, multiplier);
    const guess: DeepTimeGuess = {
      speciesId: species.id,
      tap: pin,
      distanceKm: scored.distanceKm,
      baseScore: scored.baseScore,
      multiplier,
      points: scored.points,
    };
    const next = [...guesses.filter((item) => item.speciesId !== species.id), guess];
    setGuesses(next);
    setInfoOpen(false);
    setPhase("reveal");
    requestAnimationFrame(() => liveRef.current?.focus({ preventScroll: true }));
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && infoOpen) {
        event.preventDefault();
        setInfoOpen(false);
        return;
      }
      if (phase !== "guess") return;
      const step = event.shiftKey ? 8 : 3;
      if (event.key === "Enter" && pin) {
        event.preventDefault();
        lockPin();
        return;
      }
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      setPin((current) => {
        const base = current ?? { lng: 0, lat: 20 };
        if (event.key === "ArrowUp") return { lng: base.lng, lat: Math.min(80, base.lat + step) };
        if (event.key === "ArrowDown") return { lng: base.lng, lat: Math.max(-80, base.lat - step) };
        if (event.key === "ArrowLeft") return { lng: base.lng - step, lat: base.lat };
        return { lng: base.lng + step, lat: base.lat };
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function finishRun(finalGuesses: DeepTimeGuess[]) {
    const score = finalGuesses.reduce((sum, guess) => sum + guess.points, 0);
    const before = new Set(readFossilShelf());
    const shelf = addFossilShelf(speciesIds);
    setNewFossils(speciesIds.filter((id) => !before.has(id)).length);
    setShelfCount(shelf.length);
    const run = {
      date,
      mode,
      pack: pack ?? undefined,
      puzzleNumber,
      speciesIds,
      guesses: finalGuesses,
      totalScore: score,
      completedAt: new Date().toISOString(),
    } as const;
    if (practice && pack) writePracticeBest(pack, score);
    else writeDeepTimeRun(run);
    clearDeepTimeProgress();
    if (!practice) {
      void persistDeepTimeRunRemote({
        dateKey: date,
        score,
        maxScore: DEEP_TIME_MAX_SCORE,
        speciesIds,
        detailJson: JSON.stringify(finalGuesses.map((guess) => ({ id: guess.speciesId, points: guess.points }))),
        completedAt: run.completedAt,
      });
    }
    setPhase("summary");
  }

  function goNext() {
    if (roundIndex >= speciesIds.length - 1) {
      finishRun(guesses);
      return;
    }
    setRoundIndex((value) => value + 1);
    setPin(null);
    setDrift(0);
    setInfoOpen(false);
    setPhase("specimen");
  }

  async function shareRun() {
    const percents = guesses.map((guess) => guess.baseScore);
    const text = formatDeepTimeShareText({
      puzzleNumber,
      totalScore,
      percents,
      origin: resolveShareOrigin(),
    });
    try {
      await navigator.clipboard.writeText(text);
      setShareNote("Copied spoiler-free result");
    } catch {
      setShareNote(text);
    }
  }

  if (phase === "summary") {
    const played = speciesIds.map((id) => getDeepTimeSpecies(id)).filter(Boolean) as DeepTimeSpecies[];
    return (
      <div className="deep-time-page deep-time-play-page ds-stack" data-testid="deep-time-summary" data-deep-time-play="true">
        <p className="ds-kicker">Lost Worlds · complete</p>
        <div className="ds-card" style={{ borderColor: "rgba(229,179,92,.45)", padding: 16 }}>
          <div className="flex items-end justify-between gap-3">
            <h1 className="font-serif text-3xl">Expedition logged</h1>
            <p className="deep-time-score font-serif text-4xl text-[var(--accent-brass)]">
              {totalScore}
              <span className="text-base text-[var(--ink-muted)]"> / 1,000</span>
            </p>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-[var(--border-brass)] p-2">
              <div className="text-lg font-semibold">{deepTimeStreak(today)}</div>
              <div className="text-[11px] tracking-wide text-[var(--ink-muted)]">DAY STREAK</div>
            </div>
            <div className="rounded-lg border border-[var(--border-emerald)] p-2">
              <div className="text-lg font-semibold">{newFossils || played.length}</div>
              <div className="text-[11px] tracking-wide text-[var(--ink-muted)]">NEW FOSSILS</div>
            </div>
            <div className="rounded-lg border border-[var(--border-stat)] p-2">
              <div className="text-lg font-semibold">{oldestYearsBackLabel(played)}</div>
              <div className="text-[11px] tracking-wide text-[var(--ink-muted)]">YEARS BACK</div>
            </div>
          </div>
        </div>
        <h2 className="font-serif text-xl">Your five digs</h2>
        {played.map((item, index) => (
          <div key={item.id} className="ds-card flex items-center gap-3 p-2">
            <img src={`/deep-time/globes/${item.slice}.png`} alt="" width={46} height={46} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">{item.common}</div>
              <div className="truncate text-xs text-[var(--ink-muted)]">{item.timeChip}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-[var(--accent-brass)]">{guesses[index]?.points ?? 0}</div>
              <div className="text-[11px] text-[var(--ink-muted)]">×{DEEP_TIME_MULTIPLIERS[index]}</div>
            </div>
          </div>
        ))}
        <Link href="/deep-time/shelf" className="ds-card flex items-center justify-between p-3">
          <span>
            Fossil Shelf · {shelfCount} of 40 found
            <span className="mt-1 block text-xs text-[var(--ink-muted)]">Kept apart from the living species count</span>
          </span>
          <span className="text-[var(--accent-emerald)]">View →</span>
        </Link>
        <div className="flex gap-2">
          <button type="button" className="ds-btn-ghost flex-1" onClick={() => void shareRun()}>
            Share
          </button>
          <Link href="/deep-time" className="ds-btn-primary flex-[1.6] text-center">
            Time travel again →
          </Link>
        </div>
        {shareNote ? <p className="text-sm text-[var(--ink-secondary)]">{shareNote}</p> : null}
      </div>
    );
  }

  if (!species) {
    return <p className="deep-time-page">This Lost Worlds day could not be loaded.</p>;
  }

  const lastGuess = guesses.find((guess) => guess.speciesId === species.id);
  const earthLabel = formatDeepTimeEarthLabel(species);
  const revealCta =
    species.reveal === "plates" ? "See the plates move →" : species.reveal === "ice" ? "See the ice and sea level →" : "See islands and people →";
  const paleoFocus = deepTimeCentroid(species.sites.map(paleoPoint));
  const nowFocus = deepTimeCentroid(species.sites.map((site) => ({ lng: site.lng, lat: site.lat })));
  const revealFocus = lastGuess
    ? deepTimeCentroid([lastGuess.tap, ...species.sites.map(paleoPoint)])
    : paleoFocus;

  return (
    <div className="deep-time-page deep-time-play-page" data-testid="deep-time-game" data-deep-time-play="true">
      <div className="deep-time-hud mb-3">
        <Link href="/deep-time" className="ds-btn-ghost">
          Deep Time
        </Link>
        <div className="deep-time-round" aria-live="polite">
          <span>
            {roundIndex + 1}/5
          </span>
          <span className="deep-time-round-dots" aria-hidden="true">
            {speciesIds.map((id, index) => (
              <i key={id} className={index === roundIndex ? "is-current" : index < roundIndex ? "is-done" : ""} />
            ))}
          </span>
        </div>
        <div className="ml-auto rounded-full border border-[var(--border-brass)] px-3 py-2 text-sm text-[var(--accent-brass)]">
          {totalScore} PTS
        </div>
      </div>

      {phase === "specimen" ? (
        <section data-testid="deep-time-specimen">
          <h1 className="font-serif text-3xl">{species.common}</h1>
          <div className="deep-time-stage mt-3">
            <span className="deep-time-chip deep-time-chip-brass absolute left-3 top-3 z-10">{species.timeChip}</span>
            <img src={species.image} alt={`${species.common} museum specimen`} />
          </div>
          <p className="mt-3 italic text-[var(--ink-secondary)]">{species.binomial}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="deep-time-chip">{species.group}</span>
            <span className="deep-time-chip" style={{ borderColor: "rgba(224,122,106,.5)", color: "#F0A090" }}>
              Extinct
            </span>
            <span className="deep-time-chip">{species.size}</span>
          </div>
          <h2 className="mt-4 font-serif text-xl">Where did it live?</h2>
          <p className="mt-1 text-[var(--ink-secondary)]">{species.guessHint}</p>
          <p className="mt-2 text-xs text-[var(--ink-muted)]">{formatDeepTimeImageCredit(species.imageCredit)}</p>
          <button type="button" className="ds-btn-primary mt-4 w-full" onClick={() => setPhase("guess")}>
            See the ancient Earth →
          </button>
        </section>
      ) : null}

      {phase === "guess" ? (
        <section className="deep-time-play-guess" data-testid="deep-time-guess">
          <div className="deep-time-guess-side">
            <div className="deep-time-guess-compact mb-3 flex items-center gap-2">
              <img src={species.image} alt="" width={44} height={44} className="rounded-lg object-contain" />
              <div className="min-w-0">
                <div className="truncate font-serif text-lg">{species.common}</div>
                <div className="text-xs text-[var(--ink-muted)]">Where did it live?</div>
              </div>
            </div>
            <div className="deep-time-desktop-specimen">
              <p className="ds-kicker">
                Round {roundIndex + 1} · {species.timeChip}
              </p>
              <h1 className="mt-1 font-serif text-3xl">{species.common}</h1>
              <div className="deep-time-stage mt-3">
                <span className="deep-time-chip deep-time-chip-brass absolute left-3 top-3 z-10">{species.timeChip}</span>
                <img src={species.image} alt={`${species.common} museum specimen`} />
              </div>
              <p className="mt-3 italic text-[var(--ink-secondary)]">{species.binomial}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="deep-time-chip">{species.group}</span>
                <span className="deep-time-chip" style={{ borderColor: "rgba(224,122,106,.5)", color: "#F0A090" }}>
                  Extinct
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{species.guessHint}</p>
              <p className="mt-4 text-xs text-[var(--ink-muted)]">Keyboard: arrow keys move the pin, Enter locks it in</p>
            </div>
          </div>
          <div className="deep-time-guess-map">
            <div className="mb-2 flex justify-center">
              <button
                type="button"
                className="deep-time-chip deep-time-chip-brass"
                onClick={() => setInfoOpen((open) => !open)}
                aria-expanded={infoOpen}
                aria-controls="deep-time-coast-note"
              >
                Earth · {earthLabel} ⓘ
              </button>
            </div>
            {infoOpen ? (
              <p id="deep-time-coast-note" className="deep-time-note mb-2">
                Coastlines are one reconstruction from the Cao et al. 2017 EarthByte model. Other scientific models differ,
                especially shorelines and shallow seas.
              </p>
            ) : null}
            <LazyDeepTimeGlobe
              slice={species.slice}
              pin={pin}
              interactive
              showZoom
              onPick={setPin}
              label={`Earth ${earthLabel}. Drop a pin where you think ${species.common} lived.`}
            />
            <div className="ds-card deep-time-lock-bar mt-3 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="ds-kicker">Your pin</p>
                  <p className="text-sm">{pin ? "Tap the globe to move the pin" : "Tap the globe to drop a pin"}</p>
                </div>
              </div>
              <button type="button" className="ds-btn-primary mt-3 w-full" disabled={!pin} onClick={lockPin}>
                Lock in pin
              </button>
              <p className="mt-2 text-center text-xs text-[var(--ink-muted)]">
                Drag to spin the globe · pinch to zoom · arrow keys move the pin
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {phase === "reveal" && lastGuess ? (
        <section className="deep-time-reveal" data-testid="deep-time-reveal">
          <div className="mb-2 flex justify-center">
            <span className="deep-time-chip deep-time-chip-brass">Then · {earthLabel}</span>
          </div>
          <LazyDeepTimeGlobe
            slice={species.slice}
            pin={lastGuess.tap}
            sites={species.sites}
            showFossils
            drift={0}
            interactive={false}
            focus={revealFocus}
            label={`Recorded fossil sites for ${species.common} on Earth ${earthLabel}`}
          />
          <div ref={liveRef} tabIndex={-1} className="ds-card mt-3 p-3" style={{ borderColor: "rgba(229,179,92,.34)" }}>
            <p className="ds-kicker">
              Round {roundIndex + 1} · {species.common}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h1 className="font-serif text-2xl">{formatDeepTimeDistance(lastGuess.distanceKm)}</h1>
              <div className="text-right">
                <div className="font-serif text-3xl text-[var(--accent-brass)]">{lastGuess.points}</div>
                <div className="text-[11px] tracking-wide text-[var(--ink-muted)]">POINTS</div>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="deep-time-chip">Your pin</span>
              <span className="deep-time-chip">Fossil sites · {species.siteCount}</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{species.lived}</p>
            <p className="deep-time-note">
              <b className="text-[var(--accent-sky)]">What we know:</b> dots are recorded fossil finds, not every place it
              lived. Coastlines are one reconstruction and differ a little between scientific models.
            </p>
            <button type="button" className="ds-btn-primary mt-3 w-full" onClick={() => setPhase("plates")}>
              {revealCta}
            </button>
          </div>
        </section>
      ) : null}

      {phase === "plates" ? (
        <PlatesReveal
          species={species}
          drift={drift}
          onDrift={setDrift}
          onNext={goNext}
          lastRound={roundIndex >= speciesIds.length - 1}
          roundNumber={roundIndex + 1}
          paleoFocus={paleoFocus}
          nowFocus={nowFocus}
        />
      ) : null}
    </div>
  );
}

function PlatesReveal({
  species,
  drift,
  onDrift,
  onNext,
  lastRound,
  roundNumber,
  paleoFocus,
  nowFocus,
}: {
  species: DeepTimeSpecies;
  drift: number;
  onDrift: (value: number) => void;
  onNext: () => void;
  lastRound: boolean;
  roundNumber: number;
  paleoFocus: LngLat;
  nowFocus: LngLat;
}) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [playToken, setPlayToken] = useState(0);
  const playing = drift > 0 && drift < 1;

  useEffect(() => {
    if (reduced) {
      onDrift(0);
      return;
    }
    onDrift(0);
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2500);
      onDrift(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [species.id, reduced, onDrift, playToken]);

  const slice = drift < 0.5 ? species.slice : "now";
  const focus = drift < 0.5 ? paleoFocus : nowFocus;
  const thenLabel = formatDeepTimeEarthLabel(species);

  return (
        <section className="deep-time-plates-layout" data-testid="deep-time-plates">
      <p className="ds-kicker">Round {roundNumber} · then and now</p>
      <h1 className="font-serif text-3xl">{species.whyTitle}</h1>
      <div className="mt-3 flex gap-1 rounded-full border border-[var(--border-subtle)] p-1">
        <button type="button" className={drift === 0 ? "ds-btn-primary flex-1" : "ds-btn-quiet flex-1"} onClick={() => onDrift(0)}>
          Then
        </button>
        <button
          type="button"
          className={playing ? "ds-btn-primary flex-1" : "ds-btn-quiet flex-1"}
          onClick={() => {
            if (reduced) onDrift(1);
            else setPlayToken((value) => value + 1);
          }}
        >
          Play drift
        </button>
        <button type="button" className={drift === 1 ? "ds-btn-primary flex-1" : "ds-btn-quiet flex-1"} onClick={() => onDrift(1)}>
          Now
        </button>
      </div>
      <div className="mt-3">
        <LazyDeepTimeGlobe
          slice={slice}
          sites={species.sites}
          showFossils
          drift={drift}
          interactive={false}
          focus={focus}
          label={`${species.common} fossil sites moving from then to now`}
        />
      </div>
      <div className="deep-time-then-now mt-3">
        <div className="ds-card p-2 text-center" style={{ borderColor: "rgba(229,179,92,.45)" }}>
          <p className="ds-kicker">Then · {thenLabel}</p>
          <img src={`/deep-time/globes/species/${species.id}-then.png`} alt="" />
          <p className="text-xs text-[var(--ink-secondary)]">{species.thenCaption}</p>
        </div>
        <div className="ds-card p-2 text-center" style={{ borderColor: "rgba(76,214,138,.40)" }}>
          <p className="ds-kicker" style={{ color: "#4CD68A" }}>
            Now
          </p>
          <img src={`/deep-time/globes/species/${species.id}-now.png`} alt="" />
          <p className="text-xs text-[var(--ink-secondary)]">{species.nowCaption}</p>
        </div>
      </div>
      <label className="mt-3 block text-xs text-[var(--ink-muted)]">
        Time scrubber
        <input
          className="deep-time-scrubber mt-1 w-full"
          type="range"
          min={0}
          max={100}
          value={Math.round(drift * 100)}
          onChange={(event) => onDrift(Number(event.target.value) / 100)}
          aria-valuetext={drift < 0.5 ? thenLabel : "Today"}
        />
      </label>
      <div className="ds-card mt-3 p-3">
        <h2 className="font-serif text-lg">Why are the fossils there?</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">{species.why}</p>
      </div>
      <p className="mt-2 text-xs text-[var(--ink-muted)]">
        Fossil sites: Paleobiology Database (CC BY 4.0). Map: Cao et al. plate model, via EarthByte.
      </p>
      <button type="button" className="ds-btn-primary mt-4 w-full" onClick={onNext}>
        {lastRound ? "See the summary →" : "Next species →"}
      </button>
    </section>
  );
}
