"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { AcousticBadge } from "@/components/AcousticBadge";
import { GlobeCanvas } from "@/components/GlobeCanvas";
import { ScoreCard } from "@/components/ScoreCard";
import { ScoreCountUp } from "@/components/ScoreCountUp";
import { SpecimenImage } from "@/components/SpecimenImage";
import { REALM_LOOKUP, SPECIES_CATALOG, getSpecies } from "@/data";
import { discoverSpecies } from "@/domain/atlas";
import {
  applyStreak,
  buildDailyPuzzle,
  formatShareCard,
  hashString,
  mulberry32,
  puzzleNumberForDate,
  todayIso,
} from "@/domain/daily";
import { nearestPointOnRange } from "@/domain/geo";
import { DAILY_MULTIPLIERS, formatKm, formatRangeDistance, scoreGuess, toRoundGuess, totalScore } from "@/domain/scoring";
import type { DailyPuzzle, GameMode, LngLat, RoundGuess, RunResult, Species } from "@/domain/types";
import { playBirdsong, playHit, playMiss, playPin, setMuted } from "@/lib/audio";
import {
  loadAtlas,
  loadStats,
  persistAtlasRemote,
  persistRunRemote,
  saveAtlas,
  saveSettings,
  saveStats,
  upsertRun,
} from "@/lib/storage";

type Props = {
  modeParam?: string;
  dateParam?: string;
};

function resolveMode(modeParam?: string, dateParam?: string): GameMode {
  if (modeParam === "birds") return "birds";
  if (modeParam === "endless") return "endless";
  if (dateParam && dateParam !== todayIso()) return "archive";
  return "daily";
}

function endlessPuzzle(date: string): DailyPuzzle {
  const rng = mulberry32(hashString(`endless:${date}:${Math.floor(Date.now() / 60000)}`));
  const pool = [...SPECIES_CATALOG];
  const rounds = [];
  for (let i = 0; i < 5; i++) {
    const index = Math.floor(rng() * pool.length);
    const species = pool.splice(index, 1)[0] as Species;
    rounds.push({
      index: i,
      speciesId: species.id,
      difficulty: species.difficulty,
      multiplier: DAILY_MULTIPLIERS[i] ?? 1,
    });
  }
  return { date, puzzleNumber: puzzleNumberForDate(date), mode: "daily", rounds };
}

export function PlayGame({ modeParam, dateParam }: Props) {
  const today = todayIso();
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;
  const mode = resolveMode(modeParam, dateParam);
  const puzzle = useMemo(() => {
    if (mode === "endless") return endlessPuzzle(date);
    return buildDailyPuzzle(SPECIES_CATALOG, date, mode === "birds" ? "birds" : "daily");
  }, [date, mode]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [guesses, setGuesses] = useState<RoundGuess[]>([]);
  const [pending, setPending] = useState<LngLat | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [photoHint, setPhotoHint] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const { settings } = usePlayerStore();
  const muted = settings.muted;
  const tapToConfirm = settings.tapToConfirm;
  const [finished, setFinished] = useState<RunResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [wave, setWave] = useState(0);
  const [playingSong, setPlayingSong] = useState(false);
  const [runStarted, setRunStarted] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const nextRoundRef = useRef<() => void>(() => {});
  const playSongRef = useRef<() => void>(() => {});

  const round = puzzle.rounds[roundIndex];
  const species = round ? getSpecies(round.speciesId) : null;
  const currentGuess = guesses[roundIndex] ?? null;
  const score = totalScore(guesses);

  useEffect(() => {
    setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if ((event.key === "Enter" || event.key === " ") && revealed && !finished) {
        event.preventDefault();
        nextRoundRef.current();
      }
      if ((event.key === "f" || event.key === "F") && revealed && !finished) {
        event.preventDefault();
        setNoteOpen((value) => !value);
      }
      if ((event.key === "r" || event.key === "R") && mode === "birds" && !revealed && !finished) {
        event.preventDefault();
        playSongRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, finished, mode]);

  useEffect(() => {
    if (!playingSong) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - started) / 5000);
      setWave(t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPlayingSong(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playingSong]);

  const persistSettings = (nextMuted: boolean, nextConfirm: boolean) => {
    saveSettings({ muted: nextMuted, tapToConfirm: nextConfirm });
  };

  const commitGuess = (tap: LngLat) => {
    if (revealed || !round || !species) return;
    setRunStarted(true);
    setHintVisible(false);
    void playPin();
    const breakdown = scoreGuess({
      tap,
      species,
      multiplier: round.multiplier,
      usedPhotoHint: photoHint,
      realms: REALM_LOOKUP,
    });
    const guess = toRoundGuess(species.id, tap, photoHint, breakdown);
    const nextGuesses = [...guesses, guess];
    setGuesses(nextGuesses);
    setPending(tap);
    setRevealed(true);
    setNoteOpen(false);
    if (breakdown.insideRange) void playHit();
    else void playMiss();

    const atlas = discoverSpecies(loadAtlas(), guess, mode, new Date().toISOString());
    saveAtlas(atlas);
    const entry = atlas.find((item) => item.speciesId === species.id);
    if (entry) void persistAtlasRemote(entry);
  };

  const onTap = (tap: LngLat) => {
    if (revealed || finished) return;
    if (tapToConfirm) {
      setPending(tap);
      setRunStarted(true);
      setHintVisible(false);
      return;
    }
    commitGuess(tap);
  };

  const finishRun = (finalGuesses: RoundGuess[]) => {
    const result: RunResult = {
      id: `${mode}-${date}-${Date.now()}`,
      date,
      mode,
      puzzleNumber: puzzle.puzzleNumber,
      guesses: finalGuesses,
      totalScore: totalScore(finalGuesses),
      maxScore: 1000,
      perfects: finalGuesses.filter((guess) => guess.percent >= 95).length,
      completedAt: new Date().toISOString(),
    };
    upsertRun(result);
    void persistRunRemote(result);
    const stats = loadStats();
    const streak =
      mode === "daily" || mode === "birds" ? applyStreak(stats.streak, date) : stats.streak;
    saveStats({
      streak: mode === "daily" ? streak : stats.streak,
      totalRuns: stats.totalRuns + 1,
      totalPerfects: stats.totalPerfects + result.perfects,
      bestDailyScore: mode === "daily" ? Math.max(stats.bestDailyScore, result.totalScore) : stats.bestDailyScore,
      birdsRuns: mode === "birds" ? stats.birdsRuns + 1 : stats.birdsRuns,
    });
    setFinished(result);
  };

  const nextRound = () => {
    if (roundIndex >= 4) {
      finishRun(guesses);
      return;
    }
    setRoundIndex((value) => value + 1);
    setPending(null);
    setRevealed(false);
    setPhotoHint(false);
    setNoteOpen(false);
    setWave(0);
  };

  const playSong = async () => {
    if (!species) return;
    setPlayingSong(true);
    setWave(0);
    try {
      await playBirdsong(species.id, species.media.audioUrl);
    } catch {
      // Playback always resolves to a clip or a synthesized chirp.
    }
  };

  useEffect(() => {
    nextRoundRef.current = nextRound;
    playSongRef.current = () => {
      void playSong();
    };
  });

  const arcTarget = useMemo(
    () => (currentGuess && species ? nearestPointOnRange(currentGuess.tap, species.range) : null),
    [currentGuess, species],
  );

  if (!round || !species) return null;

  const kmLabel = currentGuess ? formatKm(currentGuess.distanceKm) : null;

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#081018]">
      <div className="absolute inset-0">
        <GlobeCanvas
          className="h-full w-full"
          framing="play"
          pin={pending}
          range={revealed ? species.range : null}
          arcTo={revealed ? arcTarget : null}
          kmLabel={revealed && currentGuess && currentGuess.distanceKm > 0 ? kmLabel : null}
          flyTarget={revealed && pending ? { pin: pending, range: species.range } : null}
          resetView={!revealed && roundIndex > 0}
          onTap={onTap}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-44 bg-gradient-to-b from-[#060b0f]/80 via-[#060b0f]/35 to-transparent md:hidden" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4 md:p-6">
        <div className="pointer-events-auto max-w-md">
          <div className="mb-2 flex items-center gap-3 text-[11px] tracking-[0.16em] text-[#c5d2cb]">
            <Link href="/" className="rounded-full border border-white/10 px-2 py-1 hover:bg-white/5">
              MENU
            </Link>
            <span>
              BIOTAP #{puzzle.puzzleNumber} · {date}
            </span>
          </div>
          <div className="flex items-start gap-3">
            {mode !== "birds" || photoHint || revealed ? (
              <button
                type="button"
                onClick={() => setLightbox(true)}
                className="h-16 w-16 overflow-hidden rounded-xl border border-white/15 bg-black/30"
              >
                <SpecimenImage
                  src={species.media.photoThumbUrl}
                  alt={species.commonName}
                  className="h-full w-full object-cover"
                />
              </button>
            ) : (
              <AcousticBadge playing={playingSong} />
            )}
            <div>
              <h1 className="font-serif text-3xl leading-none text-white md:text-4xl">
                Find {species.commonName}
              </h1>
              <p className="mt-1 text-sm text-[#d5e0da]">{species.fieldHook}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            {puzzle.rounds.map((item, index) => (
              <span
                key={item.speciesId}
                className={`h-1.5 flex-1 rounded-full ${
                  index < roundIndex || (index === roundIndex && revealed)
                    ? "bg-[#4ad691]"
                    : index === roundIndex
                      ? "bg-[#e6a84c]"
                      : "bg-white/15"
                }`}
              />
            ))}
          </div>
          <p className="mt-1 text-[11px] tracking-[0.14em] text-[#9aaba3]">
            {roundIndex + 1}/5 · ×{round.multiplier} · TIER {round.difficulty}
          </p>
          <div className="mt-2 inline-flex items-center gap-3 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs text-[#eef3ee]">
            <span className="tabular">SCORE {score}</span>
            <button
              type="button"
              onClick={() => {
                persistSettings(!muted, tapToConfirm);
              }}
            >
              {muted ? "UNMUTE" : "MUTE"}
            </button>
            <button
              type="button"
              onClick={() => {
                persistSettings(muted, !tapToConfirm);
              }}
            >
              {tapToConfirm ? "TAP TO CONFIRM" : "INSTANT TAP"}
            </button>
          </div>
          <p
            className={`mt-3 w-fit rounded-full border border-white/12 bg-black/45 px-3 py-1.5 text-xs tracking-[0.04em] text-[#eef3ee] transition-opacity duration-500 ${
              hintVisible && !runStarted && !revealed ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            Tap where you think it lives
          </p>
        </div>
      </div>

      {mode === "birds" && !revealed && (
        <div className="absolute bottom-6 left-1/2 z-10 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl border border-white/10 bg-[#111917]/80 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void playSong()}
              className="rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            >
              {playingSong ? "Playing…" : "Play / Replay"}
            </button>
            <button
              type="button"
              disabled={photoHint}
              onClick={() => setPhotoHint(true)}
              className="rounded-full border border-white/15 px-3 py-2 text-xs text-[#eef3ee] disabled:opacity-50"
            >
              Photo Hint (−15 pts)
            </button>
          </div>
          <div className="mt-3 h-10 overflow-hidden rounded-lg bg-black/30 px-2">
            <div className="flex h-full items-end gap-1">
              {Array.from({ length: 28 }).map((_, index) => {
                const active = playingSong && wave > index / 28;
                const pulse = playingSong ? Math.sin((wave * 18 + index) * 0.9) * 6 : 0;
                const height = Math.max(6, 10 + ((index * 17) % 18) + pulse);
                return (
                  <span
                    key={index}
                    className={`w-full rounded-full ${active ? "bg-[#e6a84c]" : "bg-white/15"}`}
                    style={{ height }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tapToConfirm && pending && !revealed && (
        <button
          type="button"
          onClick={() => commitGuess(pending)}
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#e6a84c] px-5 py-2.5 text-sm font-semibold text-[#1a1408]"
        >
          Confirm pin
        </button>
      )}

      {revealed && currentGuess && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-x-3 bottom-4 w-auto rounded-2xl bg-[#081018]/72 p-3 text-left shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-[2px] md:inset-x-auto md:bottom-auto md:right-8 md:top-24 md:w-[min(92vw,380px)] md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
            <p className="font-serif text-5xl text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] md:text-6xl">
              <ScoreCountUp value={currentGuess.percent} />
              <span className="ml-2 text-2xl text-[#4ad691]">+{currentGuess.points} pts</span>
            </p>
            <p className="mt-1 text-sm italic text-[#f3f7f4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.binomial}</p>
            <p className="text-xs tracking-[0.16em] text-[#4ad691] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.realm.toUpperCase()} REALM</p>
            <p className="mt-2 text-sm text-[#eef3ee] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.whyHere}</p>
            <p className="mt-2 text-xs tracking-[0.04em] text-[#c5d2cb] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {formatRangeDistance(currentGuess.distanceKm)}
            </p>
            <div className="pointer-events-auto mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setNoteOpen((value) => !value)}
                className="rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-sm"
              >
                Field Note {noteOpen ? "↓" : "↑"}
              </button>
              <button
                type="button"
                onClick={nextRound}
                className="rounded-full bg-[#e6a84c] px-4 py-1.5 text-sm font-semibold text-[#1a1408]"
              >
                {roundIndex >= 4 ? "See Score →" : "Next Round →"}
              </button>
            </div>
            {noteOpen && (
              <div className="pointer-events-auto mt-3 max-h-[42vh] overflow-auto rounded-2xl border border-white/10 bg-[#111917]/88 p-3 text-left text-sm text-[#d5e0da] md:max-h-[52vh]">
                <p className="font-serif text-base italic text-white">{species.fieldNote.binomial}</p>
                <p className="mt-1 text-xs tracking-[0.12em] text-[#9aaba3]">
                  {species.fieldNote.family} · {species.fieldNote.order}
                </p>
                <p className="mt-2 text-xs tracking-[0.14em] text-[#4ad691]">
                  {species.realm.toUpperCase()} REALM
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[species.fieldNote.biome, species.fieldNote.elevation, species.fieldNote.climate].map((tag) => (
                    <span key={tag} className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] text-[#eef3ee]">
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="mt-3">
                  <span className="text-[#e6a84c]">Field Cues.</span> {species.fieldNote.fieldCues}
                </p>
                <p className="mt-2">
                  <span className="text-[#e6a84c]">Why Here?</span> {species.whyHere}
                </p>
                <p className="mt-2">
                  <span className="text-[#e6a84c]">Habitat.</span> {species.fieldNote.habitat}
                </p>
                <p className="mt-1">
                  <span className="text-[#e6a84c]">Story.</span> {species.fieldNote.evolutionaryStory}
                </p>
                <p className="mt-1">{species.fieldNote.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#4ad691]/15 px-2 py-0.5 text-[11px] tracking-[0.08em] text-[#4ad691]">
                    IUCN {species.conservation}
                  </span>
                  <span className="text-[11px] text-[#9aaba3]">
                    Photo: {species.media.photoCredit}
                    {species.media.audioCredit ? ` · Audio: ${species.media.audioCredit}` : ""}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {lightbox && (
        <button
          type="button"
          className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-6"
          onClick={() => setLightbox(false)}
        >
          <SpecimenImage
            src={species.media.photoUrl}
            alt={species.commonName}
            className="max-h-[80vh] max-w-[90vw] rounded-2xl object-contain"
          />
        </button>
      )}

      {finished && (
        <ScoreCard
          result={finished}
          shareText={formatShareCard(finished, loadStats().streak.current).text}
          onInspect={(index) => {
            setFinished(null);
            setRoundIndex(index);
            const guess = finished.guesses[index];
            if (!guess) return;
            setGuesses(finished.guesses);
            setPending(guess.tap);
            setRevealed(true);
            setNoteOpen(true);
          }}
          onToast={setToast}
        />
      )}

      {toast && (
        <div className="absolute bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#4ad691] px-4 py-2 text-sm font-semibold text-[#082016]">
          {toast}
        </div>
      )}
    </div>
  );
}
