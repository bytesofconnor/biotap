"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { AcousticBadge } from "@/components/AcousticBadge";
import { BirdWaveform } from "@/components/BirdWaveform";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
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
import { getRevealFeedback } from "@/domain/reveal-feedback";
import { DAILY_MULTIPLIERS, formatKm, scoreGuess, toRoundGuess, totalScore } from "@/domain/scoring";
import { resolveTapToConfirm } from "@/domain/tap-mode";
import type { DailyPuzzle, GameMode, LngLat, RoundGuess, RunResult, Species } from "@/domain/types";
import { setMuted } from "@/lib/audio";
import { playBirdsong, stopBirdsong, syncBirdMute } from "@/lib/birdAudio";
import { playPinDrop, playRevealCue, playRoundAdvance } from "@/lib/sfx";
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

function FieldNoteBody({ species }: { species: Species }) {
  return (
    <>
      <p className="font-serif text-base italic text-white">{species.fieldNote.binomial}</p>
      <p className="mt-1 text-xs tracking-[0.12em] text-[#9aaba3]">
        {species.fieldNote.family} · {species.fieldNote.order}
      </p>
      <p className="mt-2 text-xs tracking-[0.14em] text-[#4ad691]">{species.realm.toUpperCase()} REALM</p>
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
    </>
  );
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
  const [viewportWidth, setViewportWidth] = useState(1024);
  const tapToConfirm = resolveTapToConfirm(settings.tapToConfirm, viewportWidth);
  const isMobile = viewportWidth < 768;
  const [finished, setFinished] = useState<RunResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [playingSong, setPlayingSong] = useState(false);
  const [songCaption, setSongCaption] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const songTimerRef = useRef<number>(0);
  const [runStarted, setRunStarted] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);
  const nextRoundRef = useRef<() => void>(() => {});
  const playSongRef = useRef<() => void>(() => {});

  const round = puzzle.rounds[roundIndex];
  const species = round ? getSpecies(round.speciesId) : null;
  const currentGuess = guesses[roundIndex] ?? null;
  const score = totalScore(guesses);
  const reveal = currentGuess ? getRevealFeedback(currentGuess.percent, currentGuess.distanceKm) : null;

  useEffect(() => {
    const sync = () => setViewportWidth(window.innerWidth);
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  useEffect(() => {
    setMuted(muted);
    syncBirdMute();
  }, [muted]);

  useEffect(() => {
    if (!revealed) return;
    const next = puzzle.rounds[roundIndex + 1];
    if (!next) return;
    const upcoming = getSpecies(next.speciesId);
    const image = new Image();
    image.src = upcoming.media.photoThumbUrl;
  }, [revealed, roundIndex, puzzle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (guideOpen) {
          event.preventDefault();
          setGuideOpen(false);
          return;
        }
        if (lightbox) {
          event.preventDefault();
          setLightbox(false);
          return;
        }
        if (noteOpen) {
          event.preventDefault();
          setNoteOpen(false);
          return;
        }
      }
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
  }, [revealed, finished, mode, lightbox, noteOpen, guideOpen]);

  useEffect(() => {
    return () => {
      window.clearTimeout(songTimerRef.current);
      stopBirdsong();
    };
  }, []);

  const persistSettings = (nextMuted: boolean, nextConfirm: boolean) => {
    saveSettings({ muted: nextMuted, tapToConfirm: nextConfirm });
  };

  const commitGuess = (tap: LngLat, alreadyPinned: boolean) => {
    if (revealed || !round || !species) return;
    setRunStarted(true);
    setHintVisible(false);
    if (!alreadyPinned) void playPinDrop();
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
    const feedback = getRevealFeedback(guess.percent, guess.distanceKm);
    void playRevealCue(feedback.sfxCue);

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
      void playPinDrop();
      return;
    }
    commitGuess(tap, false);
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
    void playRoundAdvance();
    if (roundIndex >= 4) {
      finishRun(guesses);
      return;
    }
    setRoundIndex((value) => value + 1);
    setPending(null);
    setRevealed(false);
    setPhotoHint(false);
    setNoteOpen(false);
    setPlayingSong(false);
    setSongCaption(null);
    stopBirdsong();
  };

  const playSong = async () => {
    if (!species) return;
    window.clearTimeout(songTimerRef.current);
    setPlayingSong(true);
    setSongCaption(null);
    try {
      const playback = await playBirdsong(species.id, species.media.audioUrl, species.fieldNote.family);
      setSongCaption(playback.caption);
      songTimerRef.current = window.setTimeout(() => {
        setPlayingSong(false);
      }, playback.durationMs);
    } catch {
      setPlayingSong(false);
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
  const celebrationClass =
    reveal?.celebration === "emerald-pulse"
      ? "reveal-emerald-pulse"
      : reveal?.celebration === "gold-shimmer"
        ? "reveal-gold-shimmer"
        : "";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden overscroll-none bg-[#00000f]">
      <div className="absolute inset-0">
        <GlobeCanvas
          className="h-full w-full"
          framing="play"
          pin={pending}
          pinPending={Boolean(pending && tapToConfirm && !revealed)}
          range={revealed ? species.range : null}
          arcTo={revealed ? arcTarget : null}
          kmLabel={revealed && currentGuess && currentGuess.distanceKm > 0 ? kmLabel : null}
          flyTarget={revealed && pending ? { pin: pending, range: species.range } : null}
          resetView={!revealed && roundIndex > 0}
          idleDrift={!revealed && !finished}
          onTap={onTap}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-44 bg-gradient-to-b from-[#060b0f]/80 via-[#060b0f]/35 to-transparent md:hidden" />
      <div className="pointer-events-none safe-hud-top absolute inset-x-0 top-0 z-10 p-4 md:p-6">
        <div className="pointer-events-auto max-w-md">
          <div className="mb-2 flex items-center gap-3 text-[11px] tracking-[0.16em] text-[#c5d2cb]">
            <Link
              href="/"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/10 px-3 py-2 hover:bg-white/5"
            >
              MENU
            </Link>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/10 px-3 py-2 hover:bg-white/5"
            >
              FIELD GUIDE
            </button>
            <span>
              BIOTAP #{puzzle.puzzleNumber} · {date}
            </span>
          </div>
          <div className="flex items-start gap-3">
            {mode !== "birds" || photoHint || revealed ? (
              <button
                type="button"
                onClick={() => setLightbox(true)}
                className="h-16 w-16 min-h-11 min-w-11 overflow-hidden rounded-xl border border-white/15 bg-black/30"
                aria-label={`Inspect ${species.commonName} photo`}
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
          <div className="hud-panel mt-2 inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs text-[#eef3ee]">
            <span className="tabular px-1">SCORE {score}</span>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2"
              onClick={() => {
                persistSettings(!muted, tapToConfirm);
              }}
            >
              {muted ? "UNMUTE" : "MUTE"}
            </button>
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2"
              onClick={() => {
                persistSettings(muted, !tapToConfirm);
              }}
            >
              {tapToConfirm ? "CONFIRM PIN" : "INSTANT TAP"}
            </button>
          </div>
          <p
            className={`hud-panel mt-3 w-fit rounded-full px-3 py-1.5 text-xs tracking-[0.04em] text-[#eef3ee] transition-opacity duration-500 ${
              hintVisible && !runStarted && !revealed ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            {tapToConfirm ? "Drop a pin, then lock in your guess" : "Tap where you think it lives"}
          </p>
        </div>
      </div>

      {mode === "birds" && !revealed && !(tapToConfirm && pending) && (
        <div className="hud-panel safe-hud-bottom absolute left-1/2 z-10 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl p-4">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void playSong()}
              className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
            >
              {playingSong ? "Playing…" : "Play / Replay"}
            </button>
            <button
              type="button"
              disabled={photoHint}
              onClick={() => setPhotoHint(true)}
              className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-3 py-2 text-xs text-[#eef3ee] disabled:opacity-50"
            >
              Photo Hint (−15 pts)
            </button>
          </div>
          <BirdWaveform playing={playingSong} />
          {songCaption && (
            <p className="mt-2 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{songCaption}</p>
          )}
        </div>
      )}

      {tapToConfirm && pending && !revealed && (
        <button
          type="button"
          onClick={() => commitGuess(pending, true)}
          className="safe-hud-bottom absolute left-1/2 z-10 inline-flex min-h-11 -translate-x-1/2 items-center rounded-full bg-[#e6a84c] px-6 py-3 text-sm font-semibold text-[#1a1408] shadow-[0_10px_28px_rgba(230,168,76,0.35)]"
        >
          Lock In Guess
        </button>
      )}

      {revealed && currentGuess && reveal && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <div
            className={`hud-panel absolute inset-x-3 w-auto rounded-2xl p-3 text-left shadow-[0_12px_40px_rgba(0,0,0,0.45)] md:inset-x-auto md:bottom-auto md:right-8 md:top-24 md:w-[min(92vw,380px)] md:border-transparent md:bg-transparent md:p-0 md:shadow-none ${
              isMobile ? "bottom-[calc(5.75rem+env(safe-area-inset-bottom))]" : "bottom-4"
            }`}
          >
            <p className={`font-serif text-5xl text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] md:text-6xl ${celebrationClass}`}>
              <ScoreCountUp value={currentGuess.percent} />
              <span className="ml-2 text-2xl text-[#4ad691]">+{currentGuess.points} pts</span>
            </p>
            <p className="hud-panel mt-2 inline-flex rounded-full px-2.5 py-1 text-[11px] tracking-[0.14em] text-[#e6a84c]">
              {reveal.badge.toUpperCase()}
            </p>
            <p className="mt-1 text-sm italic text-[#f3f7f4] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.binomial}</p>
            <p className="text-xs tracking-[0.16em] text-[#4ad691] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.realm.toUpperCase()} REALM</p>
            <p className="mt-2 text-sm text-[#eef3ee] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">{species.whyHere}</p>
            <p className="mt-2 text-xs tracking-[0.04em] text-[#c5d2cb] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {reveal.distanceCopy}
            </p>
            <div className={`pointer-events-auto mt-4 flex flex-wrap gap-2 ${isMobile ? "hidden" : ""}`}>
              <button
                type="button"
                onClick={() => setNoteOpen((value) => !value)}
                className="hud-panel inline-flex min-h-11 items-center rounded-full px-3 py-1.5 text-sm"
              >
                Field Note {noteOpen ? "↓" : "↑"}
              </button>
              <button
                type="button"
                onClick={nextRound}
                className="inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-1.5 text-sm font-semibold text-[#1a1408]"
              >
                {roundIndex >= 4 ? "See Score →" : "Next Round →"}
              </button>
            </div>
            {noteOpen && !isMobile && (
              <div className="hud-panel pointer-events-auto mt-3 max-h-[52vh] overflow-auto rounded-2xl p-3 text-left text-sm text-[#d5e0da]">
                <FieldNoteBody species={species} />
              </div>
            )}
          </div>
        </div>
      )}

      {revealed && isMobile && (
        <div className="safe-pad-bottom absolute inset-x-0 bottom-0 z-40 flex gap-2 bg-gradient-to-t from-[#081018] via-[#081018]/92 to-transparent px-3 pt-3">
          <button
            type="button"
            onClick={() => setNoteOpen((value) => !value)}
            className="hud-panel inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-3 py-2 text-sm"
          >
            Field Note {noteOpen ? "↓" : "↑"}
          </button>
          <button
            type="button"
            onClick={nextRound}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
          >
            {roundIndex >= 4 ? "See Score →" : "Next Round →"}
          </button>
        </div>
      )}

      {isMobile && (
        <div
          className={`field-note-sheet hud-panel fixed inset-x-0 bottom-0 z-30 flex max-h-[68dvh] flex-col rounded-t-[28px] shadow-[0_-18px_50px_rgba(0,0,0,0.45)] ${
            noteOpen && revealed ? "is-open pointer-events-auto" : "pointer-events-none"
          }`}
          style={{ paddingBottom: "calc(4.75rem + env(safe-area-inset-bottom))" }}
          aria-hidden={!(noteOpen && revealed)}
        >
          <div className="sticky top-0 z-10 rounded-t-[28px] bg-[rgba(8,16,20,0.96)] px-4 pb-2 pt-3">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/20" />
            <div className="flex items-center justify-between gap-3">
              <p className="font-serif text-xl text-white">Field Note</p>
              <button
                type="button"
                onClick={() => setNoteOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/12 px-3 text-sm text-[#d5e0da]"
              >
                Close
              </button>
            </div>
          </div>
          <div className="overflow-auto px-4 pb-4 text-left text-sm text-[#d5e0da]">
            <FieldNoteBody species={species} />
          </div>
        </div>
      )}

      {lightbox && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/82 p-4 md:p-8">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close species photo"
            onClick={() => setLightbox(false)}
          />
          <figure className="relative z-10 flex max-h-[100dvh] w-full max-w-5xl flex-col items-center">
            <SpecimenImage
              src={species.media.photoUrl}
              alt={species.commonName}
              className="max-h-[82dvh] w-full rounded-2xl object-contain"
            />
            <figcaption className="mt-3 max-w-2xl text-center text-xs tracking-[0.04em] text-[#d5e0da]">
              {species.commonName} · {species.media.photoCredit}
              {species.media.photoLicense ? ` · ${species.media.photoLicense}` : ""}
            </figcaption>
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 px-4 text-sm text-[#eef3ee]"
            >
              Close
            </button>
          </figure>
        </div>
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
        <div className="safe-hud-bottom absolute left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#4ad691] px-4 py-2 text-sm font-semibold text-[#082016]">
          {toast}
        </div>
      )}

      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
