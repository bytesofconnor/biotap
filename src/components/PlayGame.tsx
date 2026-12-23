"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { AcousticBadge } from "@/components/AcousticBadge";
import { ChallengeError } from "@/components/ChallengeError";
import { DriverBadge } from "@/components/DriverBadge";
import { EarthForceCallout } from "@/components/EarthForceCallout";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { FieldSpecimenCard } from "@/components/FieldSpecimenCard";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { specimenPreviewQueue } from "@/data/specimenModels";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { GlobeSettings } from "@/components/GlobeSettings";
import { PackSummary } from "@/components/PackSummary";
import { PlayHintsSheet } from "@/components/PlayHintsSheet";
import { PlayNavMenu } from "@/components/PlayNavMenu";
import { ScoreCard } from "@/components/ScoreCard";
import { VersusScoreCard } from "@/components/VersusScoreCard";
import { INITIAL_SHEET, reduceSheet, type SheetMachine } from "@/components/fieldNoteSheet.machine";
import { getPack, isPackSlug, type PackSlug } from "@/content/practicePacks";
import { ScoreCountUp } from "@/components/ScoreCountUp";
import { SpecimenImage } from "@/components/SpecimenImage";
import { REALM_LOOKUP, SPECIES_BY_ID, SPECIES_CATALOG, getSpecies } from "@/data";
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
import { naturalistOneLiner, revealTakeaway } from "@/domain/reveal-copy";
import { habitatElevationHint, MAX_DEDUCTION_HINTS } from "@/domain/hints";
import {
  initialsForName,
  sampleGroupPeerRuns,
  spreadOverlappingPins,
  visibleGroupPins,
} from "@/domain/groupPins";
import { DAILY_MULTIPLIERS, formatKm, scoreGuess, toRoundGuess, totalScore } from "@/domain/scoring";
import { resolveTapToConfirm } from "@/domain/tap-mode";
import type { DailyPuzzle, GameMode, LngLat, RoundGuess, RunResult, Species } from "@/domain/types";
import { setMuted, unlockAudioFromGesture } from "@/lib/audio";
import { playBirdsong, stopBirdsong, syncBirdMute } from "@/lib/birdAudio";
import { hasBirdModeRecording } from "@/data/verifiedBirdAudio";
import { fieldRecordingCreditForReveal } from "@/lib/birdCredit";
import { EMPTY_LOCAL_GROUPS, loadLocalGroups } from "@/lib/localGroups";
import {
  buildRematchToken,
  catalogHasChallengeSpecies,
  decodeChallenge,
  type ChallengePayload,
} from "@/lib/challenge";
import { CHALLENGE_COPIED_TOAST, shareChallengeLink } from "@/lib/shareChallenge";
import { driverForSpecies, forceCategoryForDriver } from "@/lib/earthForces/drivers";
import { primaryForceForSpecies } from "@/lib/earthForces/speciesForce";
import type { ForcesFocus } from "@/lib/earthForces/earthForcesLayers";
import {
  readEarthForcesPreference,
  subscribeEarthForces,
  writeEarthForcesPreference,
} from "@/lib/earthForces/preference";
import { readLatLinesPreference, subscribeLatLines, writeLatLinesPreference } from "@/lib/geo/latitudeGuides";
import { loadPackStats, recordPackPlay, savePackStats } from "@/lib/packs/packStats";
import { selectPackRounds } from "@/lib/packs/selectPackRounds";
import { playPinDrop, playRevealCue, playRoundAdvance } from "@/lib/sfx";
import {
  findRunSafe,
  loadAtlas,
  loadStats,
  persistAtlasRemote,
  persistRunRemote,
  flushRunRetryQueue,
  convexConfigured,
  saveAtlas,
  saveSettings,
  saveStats,
  upsertRun,
  type PlayerSettings,
} from "@/lib/storage";
import {
  clearPlaySession,
  loadPlaySession,
  savePlaySession,
  sessionMatches,
  type MobilePlayPhase,
} from "@/lib/playSession";
import { isTutorialDone, markTutorialDone, TUTORIAL_SPECIES_ID } from "@/lib/tutorial";

type Props = {
  modeParam?: string;
  dateParam?: string;
  packParam?: string;
  replayParam?: string;
  challengeParam?: string;
  specimenParam?: string;
};

function resolveMode(
  modeParam?: string,
  dateParam?: string,
  packParam?: string,
  challengeParam?: string,
): GameMode {
  if (challengeParam) return "challenge";
  if (packParam && isPackSlug(packParam)) return "pack";
  if (modeParam === "birds") return "birds";
  if (modeParam === "endless") return "endless";
  if (dateParam && dateParam !== todayIso()) return "archive";
  return "daily";
}

function readChallenge(challengeParam?: string): { payload: ChallengePayload | null; error: string | null } {
  if (!challengeParam) return { payload: null, error: null };
  const decoded = decodeChallenge(challengeParam);
  if (!decoded.ok) return { payload: null, error: decoded.error };
  if (!catalogHasChallengeSpecies(decoded.payload.speciesIds, Object.keys(SPECIES_BY_ID))) {
    return { payload: null, error: "This challenge link is invalid or corrupted." };
  }
  return { payload: decoded.payload, error: null };
}

function subscribeLocalGroups(listener: () => void): () => void {
  window.addEventListener("biotap-storage", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-storage", listener);
    window.removeEventListener("storage", listener);
  };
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

function playSpeciesName(species: Species, tutorialActive: boolean): string {
  if (tutorialActive && species.id === TUTORIAL_SPECIES_ID) return "Galápagos Marine Iguana";
  return species.commonName;
}

function compactDailyBadge(puzzleNumber: number, date: string): string {
  const [, month, day] = date.split("-").map(Number);
  const label = new Date(Date.UTC(2026, (month ?? 1) - 1, day ?? 1)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return `#${puzzleNumber} · ${label}`;
}

function FieldNoteBody({
  species,
  onLearnMore,
  compactHeader = false,
}: {
  species: Species;
  onLearnMore?: () => void;
  compactHeader?: boolean;
}) {
  const driver = driverForSpecies(species);
  const unverified = species.conservation === "Status unverified";
  return (
    <>
      {!compactHeader && (
        <>
          <p className="font-serif text-base italic text-[var(--ink-primary)]">{species.fieldNote.binomial}</p>
          <p className="mt-2 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">
            {species.realm.toUpperCase()} REALM
          </p>
          <DriverBadge driver={driver} showWhy onLearnMore={onLearnMore} />
        </>
      )}
      <p className={`${compactHeader ? "" : "mt-3"} text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)]`}>
        {species.fieldNote.family} · {species.fieldNote.order}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[species.fieldNote.biome, species.fieldNote.elevation, species.fieldNote.climate].map((tag) => (
          <span key={tag} className="rounded-full bg-white/8 px-2 py-0.5 text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
            {tag}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[length:var(--text-sm)] leading-[1.55] text-[var(--ink-primary)]">
        <span className="font-semibold text-[var(--accent-brass)]">Field Cues.</span> {species.fieldNote.fieldCues}
      </p>
      <p className="mt-3 text-[length:var(--text-sm)] leading-[1.55] text-[var(--ink-primary)]">
        <span className="font-semibold text-[var(--accent-brass)]">Why Here?</span> {species.whyHere}
      </p>
      <p className="mt-3 text-[length:var(--text-sm)] leading-[1.55] text-[var(--ink-primary)]">
        <span className="font-semibold text-[var(--accent-brass)]">Habitat.</span> {species.fieldNote.habitat}
      </p>
      <p className="mt-3 text-[length:var(--text-sm)] leading-[1.55] text-[var(--ink-primary)]">
        <span className="font-semibold text-[var(--accent-brass)]">Story.</span> {species.fieldNote.evolutionaryStory}
      </p>
      <p className="mt-3 text-[length:var(--text-sm)] leading-[1.55] text-[var(--ink-primary)]">{species.fieldNote.body}</p>
      {species.accuracyNote && (
        <p className="mt-3 text-[length:var(--text-xs)] leading-[1.55] text-[var(--ink-secondary)]">{species.accuracyNote}</p>
      )}
      <p className="mt-3 text-[length:var(--text-xs)] text-[var(--ink-muted)]">
        {species.provenanceLabel ?? "Catalog field record"}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {unverified ? (
          <span className="rounded-full bg-white/6 px-2 py-0.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">
            Status unverified
          </span>
        ) : (
          <span className="rounded-full bg-[var(--accent-emerald-tint)] px-2 py-0.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">
            IUCN {species.conservation}
          </span>
        )}
        <span className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">
          Photo: {species.media.photoCredit}
          {species.media.audioCredit ? ` · Audio: ${species.media.audioCredit}` : ""}
        </span>
      </div>
    </>
  );
}

function subscribeSearch(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

function readSearchSnapshot() {
  return window.location.search;
}

function readSearchServerSnapshot() {
  return "";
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

export function PlayGame(props: Props) {
  const clientReady = useSyncExternalStore(subscribeClient, clientReadySnapshot, serverReadySnapshot);
  if (!clientReady) {
    return <div className="h-[100dvh] w-full bg-[#00000f]" data-testid="play-hydrating" />;
  }
  return <PlayGameReady {...props} />;
}

function PlayGameReady(props: Props) {
  const router = useRouter();
  const search = useSyncExternalStore(subscribeSearch, readSearchSnapshot, readSearchServerSnapshot);
  const query = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const modeParam = query.get("mode") ?? props.modeParam;
  const dateParam = query.get("date") ?? props.dateParam;
  const packParam = query.get("pack") ?? props.packParam;
  const replayParam = query.get("replay") ?? props.replayParam;
  const challengeParam = query.get("challenge") ?? props.challengeParam;
  const specimenParam = query.get("specimen") ?? props.specimenParam;
  const today = todayIso();
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;
  const challengeState = readChallenge(challengeParam);
  const challenge = challengeState.payload;
  const mode = resolveMode(modeParam, dateParam, packParam, challengeParam);
  const pack = packParam && isPackSlug(packParam) ? getPack(packParam) : undefined;
  const audioFirst = mode === "birds" || Boolean(pack?.audioFirst);
  const [replayNonce] = useState(() => {
    if (replayParam !== "1" || typeof window === "undefined") return 0;
    const key = `biotap.pack.replay.${packParam ?? "pack"}`;
    const existing = window.sessionStorage.getItem(key);
    if (existing) return Number(existing) || 1;
    const nonce = (hashString(`${key}:${window.sessionStorage.length}:${Math.random()}`) % 99999) + 1;
    window.sessionStorage.setItem(key, String(nonce));
    return nonce;
  });
  const specimenPreview = Boolean(specimenParam && specimenPreviewQueue(specimenParam).includes(specimenParam));
  const puzzle = useMemo(() => {
    if (specimenPreview && specimenParam) {
      const ids = specimenPreviewQueue(specimenParam);
      return {
        date,
        puzzleNumber: puzzleNumberForDate(date),
        mode: "daily" as const,
        rounds: ids.map((speciesId, index) => ({
          index,
          speciesId,
          difficulty: getSpecies(speciesId).difficulty,
          multiplier: DAILY_MULTIPLIERS[index] ?? 1,
        })),
      };
    }
    if (mode === "challenge" && challenge) {
      return {
        date,
        puzzleNumber: puzzleNumberForDate(date),
        mode: "daily" as const,
        rounds: challenge.speciesIds.map((speciesId, index) => ({
          index,
          speciesId,
          difficulty: getSpecies(speciesId).difficulty,
          multiplier: DAILY_MULTIPLIERS[index] ?? 1,
        })),
      };
    }
    if (mode === "pack" && pack) {
      const daily = buildDailyPuzzle(SPECIES_CATALOG, date, "daily");
      const dailyDone = Boolean(findRunSafe(date, "daily"));
      const session = selectPackRounds({
        pack,
        corpus: SPECIES_CATALOG,
        dateISO: date,
        attempt: replayParam === "1" ? 1 : 0,
        nonce: replayNonce,
        excludeSpeciesIds: dailyDone ? [] : daily.rounds.map((round) => round.speciesId),
      });
      return {
        date,
        puzzleNumber: puzzleNumberForDate(date),
        mode: "daily" as const,
        rounds: session.speciesIds.map((speciesId, index) => ({
          index,
          speciesId,
          difficulty: getSpecies(speciesId).difficulty,
          multiplier: session.multipliers[index] ?? 1,
        })),
      };
    }
    if (mode === "endless") return endlessPuzzle(date);
    return buildDailyPuzzle(SPECIES_CATALOG, date, mode === "birds" ? "birds" : "daily");
  }, [challenge, date, mode, pack, replayParam, replayNonce, specimenParam, specimenPreview]);

  const boot = useMemo(() => {
    const replay = replayParam === "1";
    if (!specimenPreview && (mode === "daily" || mode === "birds") && !replay) {
      const existing = findRunSafe(date, mode);
      if (existing && existing.guesses.length >= puzzle.rounds.length) {
        return {
          finished: existing,
          roundIndex: Math.max(0, existing.guesses.length - 1),
          guesses: existing.guesses,
          pending: null as LngLat | null,
          revealed: false,
          photoHint: false,
          deductionHints: 0,
          mobilePhase: "dossier" as MobilePlayPhase,
          runStarted: false,
        };
      }
    }
    const session = loadPlaySession();
    if (
      sessionMatches(session, {
        date,
        mode,
        packSlug: pack?.slug,
        specimenId: specimenPreview ? specimenParam : undefined,
        challenge: challengeParam,
      })
    ) {
      return {
        finished: null,
        roundIndex: Math.min(session.roundIndex, Math.max(0, puzzle.rounds.length - 1)),
        guesses: session.guesses,
        pending: session.pending,
        revealed: session.revealed,
        photoHint: session.photoHint,
        deductionHints: session.deductionHints,
        mobilePhase: (session.revealed ? "globe" : session.mobilePhase) as MobilePlayPhase,
        runStarted: session.runStarted,
      };
    }
    return {
      finished: null,
      roundIndex: 0,
      guesses: [] as RoundGuess[],
      pending: null as LngLat | null,
      revealed: false,
      photoHint: false,
      deductionHints: 0,
      mobilePhase: "dossier" as MobilePlayPhase,
      runStarted: false,
    };
  }, [
    challengeParam,
    date,
    mode,
    pack?.slug,
    puzzle.rounds.length,
    replayParam,
    specimenParam,
    specimenPreview,
  ]);

  const [roundIndex, setRoundIndex] = useState(boot.roundIndex);
  const [guesses, setGuesses] = useState<RoundGuess[]>(boot.guesses);
  const [pending, setPending] = useState<LngLat | null>(boot.pending);
  const [revealed, setRevealed] = useState(boot.revealed);
  const [photoHint, setPhotoHint] = useState(boot.photoHint);
  const [deductionHints, setDeductionHints] = useState(boot.deductionHints);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [showSampleGroupPins, setShowSampleGroupPins] = useState(false);
  const [livePeerState, setLivePeerState] = useState<{
    key: string;
    pins: Array<{ id: string; displayName: string; initials: string; tap: LngLat; distanceKm: number }>;
  } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [specimenSheet, setSpecimenSheet] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const { settings } = usePlayerStore();
  const muted = settings.muted;
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const tapToConfirm = resolveTapToConfirm(settings.tapToConfirm);
  const isMobile = viewportWidth < 768;
  const isWideDesktop = viewportWidth >= 1180;
  const isMedium = viewportWidth >= 768 && viewportWidth < 1180;
  const [specimenPanelOpen, setSpecimenPanelOpen] = useState(true);
  const [specimenDrawerOpen, setSpecimenDrawerOpen] = useState(false);
  const [mobilePhase, setMobilePhase] = useState<MobilePlayPhase>(boot.mobilePhase);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tutorialPhase, setTutorialPhase] = useState<"idle" | "offer" | "active">("idle");
  const [finished, setFinished] = useState<RunResult | null>(boot.finished);
  const [scorecardOpen, setScorecardOpen] = useState(Boolean(boot.finished));
  const [toast, setToast] = useState<string | null>(null);
  const [playingSong, setPlayingSong] = useState(false);
  const [songCaption, setSongCaption] = useState<string | null>(null);
  const [songAttributionUrl, setSongAttributionUrl] = useState<string | null>(null);
  const [songFailed, setSongFailed] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const latLines = useSyncExternalStore(subscribeLatLines, readLatLinesPreference, () => false);
  const earthForcesPref = useSyncExternalStore(subscribeEarthForces, readEarthForcesPreference, () => false);
  const [forcesFocus, setForcesFocus] = useState<ForcesFocus>("all");
  const [forcesScope, setForcesScope] = useState<"species" | "all">("species");
  const [sheet, setSheet] = useState<SheetMachine>(() =>
    boot.revealed ? reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true }) : INITIAL_SHEET,
  );
  const lastSheetRef = useRef<"expanded" | "peek">("expanded");
  const dragStartY = useRef(0);
  const dragStartT = useRef(0);
  const songTimerRef = useRef<number>(0);
  const [runStarted, setRunStarted] = useState(boot.runStarted);
  const [hintVisible, setHintVisible] = useState(!boot.runStarted);
  const nextRoundRef = useRef<() => void>(() => {});
  const playSongRef = useRef<() => void>(() => {});

  useEffect(() => {
    void flushRunRetryQueue();
  }, []);

  const livePeerKey = `${date}:${mode}:${roundIndex}`;
  const livePeerPins =
    revealed && livePeerState?.key === livePeerKey ? livePeerState.pins : [];
  const localGroups = useSyncExternalStore(subscribeLocalGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);

  useEffect(() => {
    if (!revealed || !convexConfigured()) return;
    let cancelled = false;
    void fetch(
      `/api/biotap/group-runs?dateKey=${date}&mode=${mode === "birds" ? "birds" : "daily"}&roundIndex=${roundIndex}&revealed=1`,
    )
      .then((response) => response.json())
      .then((payload: { pins?: Array<{ id: string; displayName: string; lng: number; lat: number; distanceKm: number }> }) => {
        if (cancelled) return;
        setLivePeerState({
          key: livePeerKey,
          pins: (payload.pins ?? []).map((pin) => ({
            id: pin.id,
            displayName: pin.displayName,
            initials: initialsForName(pin.displayName),
            tap: { lng: pin.lng, lat: pin.lat },
            distanceKm: pin.distanceKm,
          })),
        });
      })
      .catch(() => {
        if (!cancelled) setLivePeerState({ key: livePeerKey, pins: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [date, livePeerKey, mode, revealed, roundIndex]);
  const cycleForcesRef = useRef<() => void>(() => {});
  const applySheet = (event: Parameters<typeof reduceSheet>[1]) => {
    setSheet((current) => {
      const next = reduceSheet(current, event);
      if (next.state === "peek" || next.state === "expanded") lastSheetRef.current = next.state;
      return next;
    });
  };

  const round = puzzle.rounds[roundIndex];
  const tutorialActive = tutorialPhase === "active";
  const species = tutorialActive ? getSpecies(TUTORIAL_SPECIES_ID) : round ? getSpecies(round.speciesId) : null;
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
    if (finished || tutorialActive || tutorialPhase === "offer") return;
    if (mode === "challenge") return;
    savePlaySession({
      date,
      mode,
      packSlug: pack?.slug,
      specimenId: specimenPreview ? specimenParam : undefined,
      challenge: challengeParam,
      roundIndex,
      guesses,
      pending,
      revealed,
      photoHint,
      deductionHints,
      mobilePhase,
      runStarted,
    });
  }, [
    challengeParam,
    date,
    deductionHints,
    finished,
    guesses,
    mobilePhase,
    mode,
    pack?.slug,
    pending,
    photoHint,
    revealed,
    roundIndex,
    runStarted,
    specimenParam,
    specimenPreview,
    tutorialActive,
    tutorialPhase,
  ]);

  useEffect(() => {
    if (mode !== "daily" || isTutorialDone() || specimenPreview || finished) return;
    const frame = window.requestAnimationFrame(() => setTutorialPhase("offer"));
    return () => window.cancelAnimationFrame(frame);
  }, [finished, mode, specimenPreview]);

  useEffect(() => {
    setMuted(muted);
    syncBirdMute();
  }, [muted]);

  useEffect(() => {
    const unlock = () => {
      unlockAudioFromGesture();
    };
    window.addEventListener("pointerdown", unlock, { capture: true });
    window.addEventListener("touchstart", unlock, { capture: true, passive: true });
    window.addEventListener("keydown", unlock, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", unlock, { capture: true });
      window.removeEventListener("touchstart", unlock, { capture: true });
      window.removeEventListener("keydown", unlock, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (isMobile) return;
    if (!settingsOpen && !hintsOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "[data-testid='globe-settings-panel'], [data-testid='hint-panel'], [data-play-overlay-toggle]",
        )
      ) {
        return;
      }
      setSettingsOpen(false);
      setHintsOpen(false);
    };
    const frame = window.requestAnimationFrame(() => {
      window.addEventListener("pointerdown", onPointer);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [settingsOpen, hintsOpen, isMobile]);

  useEffect(() => {
    if (packParam && !isPackSlug(packParam)) router.replace("/?packs=open");
  }, [packParam, router]);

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
        if (specimenSheet) {
          event.preventDefault();
          setSpecimenSheet(false);
          return;
        }
        if (noteOpen) {
          event.preventDefault();
          setNoteOpen(false);
          return;
        }
        if (settingsOpen) {
          event.preventDefault();
          setSettingsOpen(false);
          return;
        }
        if (hintsOpen) {
          event.preventDefault();
          setHintsOpen(false);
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
        if (isMobile) {
          applySheet({ type: "TAP_HANDLE" });
        } else {
          setNoteOpen((value) => !value);
        }
      }
      if ((event.key === "g" || event.key === "G") && !guideOpen && !lightbox) {
        event.preventDefault();
        writeLatLinesPreference(!latLines);
      }
      if ((event.key === "e" || event.key === "E") && revealed && !finished && !guideOpen && !lightbox) {
        event.preventDefault();
        cycleForcesRef.current();
      }
      if ((event.key === "r" || event.key === "R") && audioFirst && !revealed && !finished) {
        event.preventDefault();
        playSongRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, finished, mode, lightbox, specimenSheet, noteOpen, guideOpen, settingsOpen, hintsOpen, audioFirst, isMobile, latLines, earthForcesPref, forcesFocus, species]);

  useEffect(() => {
    return () => {
      window.clearTimeout(songTimerRef.current);
      stopBirdsong();
    };
  }, []);

  const persistSettings = (patch: Partial<PlayerSettings>) => {
    saveSettings({ ...settings, ...patch });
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
      usedDeductionHints: deductionHints,
      realms: REALM_LOOKUP,
    });
    const guess = toRoundGuess(species.id, tap, photoHint, breakdown, deductionHints);
    const nextGuesses = [...guesses, guess];
    setGuesses(nextGuesses);
    setPending(tap);
    setRevealed(true);
    setMobilePhase("globe");
    const preferPeek =
      viewportWidth < 768 && !(roundIndex > 0 && lastSheetRef.current === "expanded");
    const nextSheet = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek });
    setSheet(nextSheet);
    if (nextSheet.state === "peek" || nextSheet.state === "expanded") lastSheetRef.current = nextSheet.state;
    setNoteOpen(isMobile && nextSheet.state === "expanded");
    if (earthForcesPref) {
      const category = forceCategoryForDriver(driverForSpecies(species).driverId);
      setForcesScope("species");
      setForcesFocus(category ?? "all");
    }
    const feedback = getRevealFeedback(guess.percent, guess.distanceKm);
    void playRevealCue(feedback.sfxCue);

    if (tutorialActive) return;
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
    if (mode !== "pack" && mode !== "challenge" && !specimenPreview) {
      saveStats({
        streak: mode === "daily" ? streak : stats.streak,
        totalRuns: stats.totalRuns + 1,
        totalPerfects: stats.totalPerfects + result.perfects,
        bestDailyScore: mode === "daily" ? Math.max(stats.bestDailyScore, result.totalScore) : stats.bestDailyScore,
        birdsRuns: mode === "birds" ? stats.birdsRuns + 1 : stats.birdsRuns,
      });
    }
    if (mode === "pack" && pack) {
      savePackStats(recordPackPlay(loadPackStats(), pack.slug, result.totalScore, date));
    }
    clearPlaySession();
    setFinished(result);
    setScorecardOpen(true);
  };

  const dismissScorecard = () => {
    setScorecardOpen(false);
    if (!finished?.guesses.length) return;
    const index = finished.guesses.length - 1;
    const guess = finished.guesses[index];
    setRoundIndex(index);
    setGuesses(finished.guesses);
    if (!guess) return;
    setPending(guess.tap);
    setRevealed(true);
    setNoteOpen(false);
    setMobilePhase("globe");
  };

  const finishTutorial = () => {
    markTutorialDone();
    setTutorialPhase("idle");
    setGuesses([]);
    setPending(null);
    setRevealed(false);
    setPhotoHint(false);
    setDeductionHints(0);
    setHintsOpen(false);
    setNoteOpen(false);
    setSpecimenSheet(false);
    setMobilePhase("dossier");
    setRunStarted(false);
    setHintVisible(true);
    setSheet(INITIAL_SHEET);
  };

  const nextRound = () => {
    void playRoundAdvance();
    if (tutorialActive) {
      finishTutorial();
      return;
    }
    if (roundIndex >= puzzle.rounds.length - 1) {
      finishRun(guesses);
      return;
    }
    setRoundIndex((value) => value + 1);
    setPending(null);
    setRevealed(false);
    setPhotoHint(false);
    setDeductionHints(0);
    setHintsOpen(false);
    setNoteOpen(false);
    setSpecimenSheet(false);
    setMobilePhase("dossier");
    setSheet(reduceSheet(sheet, { type: "NEXT_ROUND" }));
    setForcesFocus("all");
    setPlayingSong(false);
    setSongCaption(null);
    setSongAttributionUrl(null);
    setSongFailed(false);
    stopBirdsong();
  };

  const playSong = async () => {
    if (!species) return;
    window.clearTimeout(songTimerRef.current);
    setPlayingSong(true);
    setSongCaption(null);
    setSongAttributionUrl(null);
    try {
      const playback = await playBirdsong(species.id);
      setSongCaption(playback.caption);
      setSongAttributionUrl(playback.attributionUrl);
      songTimerRef.current = window.setTimeout(() => {
        setPlayingSong(false);
      }, playback.durationMs);
    } catch {
      setPlayingSong(false);
      setSongFailed(true);
    }
  };

  const cycleEarthForces = () => {
    if (!revealed || finished || !species) return;
    const category = forceCategoryForDriver(driverForSpecies(species).driverId);
    if (!earthForcesPref) {
      writeEarthForcesPreference(true);
      setForcesScope("species");
      setForcesFocus(category ?? "all");
      return;
    }
    if (forcesScope !== "all") {
      setForcesScope("all");
      setForcesFocus("all");
      return;
    }
    writeEarthForcesPreference(false);
    setForcesScope("species");
    setForcesFocus("all");
  };

  useEffect(() => {
    nextRoundRef.current = nextRound;
    playSongRef.current = () => {
      void playSong();
    };
    cycleForcesRef.current = cycleEarthForces;
  });

  const arcTarget = useMemo(
    () => (currentGuess && species ? nearestPointOnRange(currentGuess.tap, species.range) : null),
    [currentGuess, species],
  );

  const sheetPeek = isMobile && revealed && (sheet.state === "peek" || (sheet.state === "dragging" && sheet.from === "peek"));
  const sheetExpanded =
    isMobile && revealed && (sheet.state === "expanded" || sheet.state === "dragging" || sheet.state === "settling") && !sheetPeek;

  const onSheetPointerDown = (zone: "handle" | "peek" | "body", event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    dragStartY.current = event.clientY;
    dragStartT.current = performance.now();
    event.currentTarget.setPointerCapture(event.pointerId);
    const scrollTop = zone === "body" ? event.currentTarget.scrollTop : 0;
    setSheet((current) => reduceSheet(current, { type: "POINTER_DOWN", zone, scrollTop }));
  };

  const onSheetPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const dy = event.clientY - dragStartY.current;
    const dx = event.movementX;
    applySheet({ type: "POINTER_MOVE", dy, dx, scrollTop: event.currentTarget.scrollTop });
  };

  const onSheetPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    const dy = event.clientY - dragStartY.current;
    const dt = Math.max(1, performance.now() - dragStartT.current);
    applySheet({ type: "POINTER_UP", dy, velocity: dy / dt });
  };

  if (challengeParam && challengeState.error) {
    return <ChallengeError message={challengeState.error} />;
  }

  if (!round || !species) return null;

  const kmLabel = currentGuess ? formatKm(currentGuess.distanceKm) : null;
  const speciesDriver = driverForSpecies(species);
  const displaySongCredit = fieldRecordingCreditForReveal(species.id, revealed, songCaption);
  const samplePeers =
    revealed && (showSampleGroupPins || localGroups.length > 0)
      ? sampleGroupPeerRuns(species.centroid, puzzle.rounds.length)
      : [];
  const revealPeerPins = !revealed
    ? []
    : livePeerPins.length > 0
      ? livePeerPins
      : spreadOverlappingPins(
          visibleGroupPins({
            revealed,
            roundIndex,
            peers: samplePeers,
          }),
        );
  const forcesOnReveal = Boolean(revealed && !finished && earthForcesPref);
  const celebrationClass =
    reveal?.celebration === "emerald-pulse"
      ? "reveal-emerald-pulse"
      : reveal?.celebration === "gold-shimmer"
        ? "reveal-gold-shimmer"
        : "";
  const promptName = playSpeciesName(species, tutorialActive);
  const announce =
    finished && scorecardOpen
      ? ""
      : finished
        ? `Daily complete. Score ${finished.totalScore} of ${finished.maxScore}.`
      : revealed && currentGuess && reveal
        ? `${currentGuess.percent}% accuracy, ${Math.round(currentGuess.distanceKm).toLocaleString("en-US")} kilometers from nearest native range, plus ${currentGuess.points} points. ${reveal.badge}.`
        : tutorialActive
          ? `Warm-up round: Find ${promptName}. Clues: ${species.fieldHook}.`
          : `Round ${roundIndex + 1} of 5: Find ${species.commonName}. Clues: ${species.fieldHook}.`;
  const scorecardVisible = Boolean(finished && scorecardOpen);
  const reviewingComplete = Boolean(finished && !scorecardOpen);
  const mobileDossier = isMobile && !finished && mobilePhase === "dossier";
  const mobileGlobeStep = isMobile && ((!finished && !mobileDossier) || reviewingComplete);
  const showFieldDock =
    !finished && !mobileDossier && !(isMobile && revealed && (sheetExpanded || sheetPeek));
  const speciesForce = species ? primaryForceForSpecies(species) : null;
  const showWideSpecimenPanel = isWideDesktop && specimenPanelOpen && !revealed && !finished;
  const showInspectChip = !showWideSpecimenPanel && !isMobile;
  const canPlayCall =
    species.taxon === "Birds" && hasBirdModeRecording(species.id) && !songFailed && !revealed && !finished;
  const playCall = () => {
    unlockAudioFromGesture();
    void playSong();
  };
  const dockBtn =
    "btn-toggle inline-flex h-11 min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-white/12 px-3 text-xs text-[var(--ink-primary)]";
  const toggleMenu = () => {
    setMenuOpen((value) => !value);
    setHintsOpen(false);
    setSettingsOpen(false);
  };
  const toggleHints = () => {
    setHintsOpen((value) => !value);
    setSettingsOpen(false);
    setMenuOpen(false);
  };
  const toggleSettings = () => {
    setSettingsOpen((value) => !value);
    setHintsOpen(false);
    setMenuOpen(false);
  };

  return (
    <div className={`flex h-[100dvh] w-full overflow-hidden overscroll-none bg-[#00000f] ${isMobile ? "flex-col" : ""}`}>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      {isMobile && !finished && mobileDossier && (
        <section
          data-testid="mobile-species-dossier"
          data-specimen-state="expanded"
          className="flex min-h-0 flex-1 flex-col bg-[#07110d]"
        >
          <header
            data-testid="play-top-hud"
            className={`relative shrink-0 px-2.5 pb-1 pt-[max(4px,env(safe-area-inset-top))] ${menuOpen ? "z-[95]" : "z-20"}`}
          >
            <nav
              aria-label="Primary"
              data-testid="play-top-nav"
              className="flex flex-nowrap items-center justify-between gap-1.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)]"
            >
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-testid="play-menu-button"
                  data-play-overlay-toggle="menu"
                  aria-expanded={menuOpen}
                  aria-controls="play-nav-menu"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={toggleMenu}
                  className="btn-ghost touch-target inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2"
                >
                  MENU
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="btn-ghost touch-target inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2"
                >
                  GUIDE
                </button>
              </div>
              <p className="tnum inline-flex min-h-11 min-w-0 items-center truncate text-right text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
                {tutorialActive
                  ? `Warm-up · Score ${score}`
                  : `Round ${roundIndex + 1} of 5 · #${puzzle.puzzleNumber} · Score ${score}`}
              </p>
            </nav>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
            <h1 className="play-species-name font-serif text-[var(--ink-primary)]">{promptName}</h1>
            <FieldSpecimenCard
              species={species}
              showPhoto={!audioFirst || photoHint || revealed}
              playingSong={playingSong}
              onInspectPhoto={() => setLightbox(true)}
              variant="dock"
              specimens3d={settings.specimens3d !== false}
              stageActive={!lightbox}
              eyebrow={tutorialActive ? "WARM-UP · 1/1" : undefined}
              title={promptName}
              hideInspectBadge
              hideTitle
              layout="dossier"
              canPlayCall={canPlayCall}
              onPlayCall={playCall}
            />
          </div>
          <div className="shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
            <button
              type="button"
              data-testid="place-pin-cta"
              onClick={() => setMobilePhase("globe")}
              className="place-pin-cta inline-flex h-[50px] min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl bg-[#e6a84c] px-4 text-base font-semibold text-[#1a1408] shadow-[0_10px_28px_rgba(230,168,76,0.35)]"
            >
              {revealed ? "Back to Globe →" : "Place Pin on Globe →"}
            </button>
          </div>
        </section>
      )}
      {isMobile && mobileGlobeStep && (
        <header
          data-testid="play-top-hud"
          className={`relative shrink-0 px-2.5 pb-1 pt-[max(4px,env(safe-area-inset-top))] ${menuOpen ? "z-[95]" : "z-20"}`}
        >
          <nav
            aria-label="Primary"
            data-testid="play-top-nav"
            className="flex flex-nowrap items-center justify-between gap-1.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)]"
          >
            <button
              type="button"
              data-testid="play-menu-button"
              data-play-overlay-toggle="menu"
              aria-expanded={menuOpen}
              aria-controls="play-nav-menu"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={toggleMenu}
              className="btn-ghost touch-target inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2"
            >
              MENU
            </button>
            <button
              type="button"
              data-testid="mobile-species-pill"
              data-specimen-state="compact"
              aria-label={`Review ${promptName} species card`}
              onClick={() => {
                if (reviewingComplete) return;
                setMobilePhase("dossier");
              }}
              className="flex h-11 min-h-11 min-w-0 max-w-[58%] cursor-pointer items-center gap-2 rounded-full border border-white/12 bg-[#0a130f]/92 px-2 text-left"
            >
              <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/12 bg-black/30">
                <SpecimenImage src={species.media.photoThumbUrl} alt="" className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 truncate font-serif text-sm text-[var(--ink-primary)]">{promptName}</span>
              {!reviewingComplete && (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-[length:var(--text-2xs)] text-[var(--accent-brass)]">
                  Card
                  <span aria-hidden>‹</span>
                </span>
              )}
            </button>
            <p className="tnum inline-flex min-h-11 shrink-0 items-center text-right text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
              {reviewingComplete ? `${finished?.totalScore ?? score}` : `${roundIndex + 1}/5 · ${score}`}
            </p>
          </nav>
        </header>
      )}
      {showWideSpecimenPanel && species && (
        <aside
          data-testid="field-specimen-dock"
          className="flex h-full w-[340px] shrink-0 flex-col border-r border-white/12 bg-[#0a130f]/94 p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">FIELD SPECIMEN</p>
            <button
              type="button"
              data-testid="specimen-panel-toggle"
              onClick={() => setSpecimenPanelOpen(false)}
              className="inline-flex h-10 items-center rounded-xl border border-white/12 px-3 text-xs text-[var(--ink-primary)]"
            >
              Focus Globe
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <FieldSpecimenCard
              species={species}
              showPhoto={!audioFirst || photoHint || revealed}
              playingSong={playingSong}
              onInspectPhoto={() => setLightbox(true)}
              variant="dock"
              specimens3d={settings.specimens3d !== false}
              stageActive={!lightbox}
              eyebrow={tutorialActive ? "WARM-UP · 1/1" : undefined}
              title={promptName}
              canPlayCall={canPlayCall}
              onPlayCall={playCall}
            />
          </div>
        </aside>
      )}
      <main
        id="main-content"
        tabIndex={-1}
        data-testid="play-globe-stage"
        className={`relative min-h-0 min-w-0 flex-1 ${isMobile ? "flex flex-col" : ""} ${mobileDossier ? "hidden" : ""}`}
        hidden={mobileDossier}
      >
      <div
        data-testid="play-globe-frame"
        className={isMobile ? "relative min-h-0 w-full flex-1" : "absolute inset-0"}
      >
      <div className="absolute inset-0">
        <GlobeErrorBoundary>
        <GlobeCanvas
          className="h-full w-full"
          framing="play"
          latLines={latLines}
          earthForces={forcesOnReveal}
          earthForcesFocus={forcesScope === "all" ? "all" : forcesFocus}
          earthForcesFeatureId={forcesScope === "species" ? speciesForce?.id ?? null : null}
          earthForcesFeatureType={forcesScope === "species" ? speciesForce?.forceType ?? null : null}
          pin={pending}
          pinPending={Boolean(pending && tapToConfirm && !revealed)}
          range={revealed ? species.range : null}
          arcTo={revealed ? arcTarget : null}
          kmLabel={revealed && currentGuess && currentGuess.distanceKm > 0 ? kmLabel : null}
          flyTarget={revealed && pending ? { pin: pending, range: species.range } : null}
          resetView={!revealed && roundIndex > 0}
          idleDrift={!revealed && !finished}
          dragGuardMs={settings.dragGuardMs}
          pinchGuardMs={settings.pinchGuardMs}
          holdToPlace={settings.holdToPlace}
          inertiaSensitivity={settings.inertiaSensitivity}
          peerPins={revealPeerPins}
          onTap={onTap}
        />
        </GlobeErrorBoundary>
      </div>
      </div>

      <div className="hud-scrim" />
      {!isMobile && (
      <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#060b0f]/80 via-[#060b0f]/35 to-transparent md:hidden" />
      <header
        data-testid="play-top-hud"
        className={`pointer-events-none safe-hud-top absolute inset-x-0 top-0 px-3 pb-1.5 md:p-6 lg:px-5 lg:pb-2 lg:pt-4 ${
          settingsOpen || hintsOpen ? "z-50" : "z-10"
        }`}
      >
        <div className="pointer-events-auto w-full md:max-w-none lg:flex lg:flex-nowrap lg:items-center lg:gap-x-3">
          <nav
            aria-label="Primary"
            data-testid="play-top-nav"
            className="mb-1.5 flex flex-nowrap items-center justify-between gap-1.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)] lg:mb-0 lg:shrink-0"
          >
            <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/"
              className="btn-ghost touch-target inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2 md:px-3"
            >
              MENU
            </Link>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="btn-ghost touch-target inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-2.5 py-2 md:px-3"
            >
              <span className="md:hidden">GUIDE</span>
              <span className="hidden md:inline">FIELD GUIDE</span>
            </button>
            </div>
            <div className="flex min-w-0 items-center justify-end gap-1.5 lg:hidden">
              <span className="tnum inline-flex min-h-11 items-center whitespace-nowrap">
                {mode === "pack" && pack
                  ? isMobile
                    ? `PACK · ${roundIndex + 1}/5`
                    : `PACK · ${pack.title.toUpperCase()} · ROUND ${roundIndex + 1}/5`
                  : mode === "challenge"
                    ? `CHALLENGE · ${roundIndex + 1}/5`
                    : compactDailyBadge(puzzle.puzzleNumber, date)}
              </span>
              {isMobile && <span className="tnum inline-flex min-h-11 items-center whitespace-nowrap text-[var(--ink-muted)]">SCORE {score}</span>}
            </div>
          </nav>
          {mode === "challenge" && challenge && (
            <p className="mb-1.5 inline-flex max-w-full truncate rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 py-1 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">
              VERSUS · BEAT {challenge.handle.toUpperCase()}&apos;S {challenge.totalScore}
            </p>
          )}
          <div className={`flex items-start gap-2.5 md:gap-3 ${!revealed && !finished ? "" : "lg:w-full"}`}>
            {!audioFirst || photoHint || revealed ? (
              <button
                type="button"
                data-testid="specimen-open"
                onClick={() => {
                  if (isMedium) setSpecimenDrawerOpen(true);
                  else setSpecimenSheet(true);
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-1.5 ${showInspectChip ? "" : "hidden"}`}
                aria-label={`Open ${species.commonName} field specimen`}
              >
                <span className="relative h-10 w-10 min-h-10 min-w-10 overflow-hidden rounded-xl border border-white/15 bg-black/30 md:h-16 md:w-16 md:min-h-11 md:min-w-11">
                  <SpecimenImage
                    src={species.media.photoThumbUrl}
                    alt={species.commonName}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/70 px-1 text-[length:var(--text-2xs)] leading-4 text-[#f3ead7]" aria-hidden>
                    ⌕
                  </span>
                </span>
                <span className="inline-flex min-h-11 items-center rounded-full border border-[#e8e3d5]/20 bg-black/35 px-2 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
                  Inspect
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="specimen-open"
                onClick={() => {
                  if (isMedium) setSpecimenDrawerOpen(true);
                  else setSpecimenSheet(true);
                }}
                className={`flex shrink-0 cursor-pointer items-center gap-1.5 ${showInspectChip ? "" : "hidden"}`}
                aria-label={`Open ${species.commonName} field specimen`}
              >
                <span className="relative">
                  <AcousticBadge playing={playingSong} compact={isMobile} />
                  <span className="absolute bottom-0.5 right-0.5 rounded-full bg-black/70 px-1 text-[length:var(--text-2xs)] leading-4 text-[#f3ead7]" aria-hidden>
                    ⌕
                  </span>
                </span>
                <span className="inline-flex min-h-11 items-center rounded-full border border-[#e8e3d5]/20 bg-black/35 px-2 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
                  Inspect
                </span>
              </button>
            )}
            <div className={`min-w-0 flex-1 ${!revealed && !finished && showWideSpecimenPanel ? "sr-only" : ""}`}>
              {tutorialActive && (
                <p className="mb-0.5 text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
                  WARM-UP · 1/1
                </p>
              )}
              <h1 className="play-species-name hud-float font-serif text-[var(--ink-primary)]">
                {promptName}
              </h1>
              <p className="hud-float mt-0.5 line-clamp-1 text-sm text-[var(--ink-secondary)]">{species.fieldHook}</p>
            </div>
          </div>
          <div
            className={`mt-1.5 flex items-center gap-1.5 md:mt-3 md:gap-2 ${isWideDesktop ? "hidden" : ""}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={puzzle.rounds.length}
            aria-valuenow={roundIndex + (revealed ? 1 : 0)}
            aria-label={`Round ${roundIndex + 1} of ${puzzle.rounds.length}`}
          >
            {puzzle.rounds.map((item, index) => (
              <span
                key={item.speciesId}
                className={`h-1 flex-1 rounded-full md:h-1.5 ${
                  index < roundIndex || (index === roundIndex && revealed)
                    ? "bg-[var(--accent-emerald)]"
                    : index === roundIndex
                      ? "bg-[var(--accent-brass)]"
                      : "bg-white/15"
                }`}
              />
            ))}
          </div>
          <p className={`hud-float tnum mt-1 hidden text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)] md:block ${isWideDesktop ? "md:hidden" : ""}`}>
            {roundIndex + 1}/{puzzle.rounds.length} · ×{round.multiplier} · TIER {round.difficulty}
          </p>
          <p className={`tnum text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)] ${isWideDesktop ? "block" : "hidden"}`}>
            {roundIndex + 1}/{puzzle.rounds.length} · TIER {round.difficulty}
          </p>
          <span className={`tnum whitespace-nowrap text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-secondary)] ${isWideDesktop ? "ml-auto inline" : "hidden"}`}>
            {mode === "pack" && pack
              ? `PACK · ${pack.title.toUpperCase()} · ROUND ${roundIndex + 1}/5`
              : mode === "challenge"
                ? `CHALLENGE · ${roundIndex + 1}/5`
                : compactDailyBadge(puzzle.puzzleNumber, date)}
          </span>
          {!isMobile && (
            <span className="tnum ml-auto hidden text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)] md:inline">
              SCORE {reviewingComplete ? (finished?.totalScore ?? score) : score}
            </span>
          )}
          {!isMobile && revealed && livePeerPins.length === 0 && (
            <label className="hud-panel mt-2 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={showSampleGroupPins}
                onChange={(event) => setShowSampleGroupPins(event.target.checked)}
              />
              Show sample group pins
            </label>
          )}
        </div>
      </header>
      </>
      )}

      {!isMobile && (
        <p
          className={`hud-panel play-dock-offset pointer-events-none absolute left-1/2 z-10 w-fit -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs tracking-[0.04em] text-[var(--ink-primary)] transition-opacity duration-500 ${
            hintVisible && !runStarted && !revealed ? "opacity-100" : "opacity-0"
          }`}
        >
          {tapToConfirm ? "Drop a pin, then lock in your guess" : "Tap where you think it lives"}
        </p>
      )}

      {isWideDesktop && !specimenPanelOpen && !revealed && !finished && (
        <button
          type="button"
          data-testid="specimen-panel-toggle"
          onClick={() => setSpecimenPanelOpen(true)}
          className="absolute left-4 top-24 z-20 inline-flex h-10 items-center rounded-xl border border-white/12 bg-[#0a130f]/92 px-3 text-xs text-[var(--ink-primary)]"
        >
          Split View
        </button>
      )}

      {isMedium && specimenDrawerOpen && !revealed && !finished && (
        <div className="absolute inset-0 z-40">
          <button
            type="button"
            aria-label="Close specimen drawer"
            className="absolute inset-0 bg-black/45"
            onClick={() => setSpecimenDrawerOpen(false)}
          />
          <aside
            data-testid="field-specimen-dock"
            className="absolute inset-y-0 left-0 flex w-[min(92vw,340px)] flex-col border-r border-white/12 bg-[#0a130f]/96 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--ink-muted)]">FIELD SPECIMEN</p>
              <button
                type="button"
                data-testid="specimen-drawer-toggle"
                aria-label="Close"
                onClick={() => setSpecimenDrawerOpen(false)}
                className="btn-icon h-11 w-11 shrink-0 self-start rounded-full text-xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              <FieldSpecimenCard
                species={species}
                showPhoto={!audioFirst || photoHint || revealed}
                playingSong={playingSong}
                onInspectPhoto={() => {
                  setSpecimenDrawerOpen(false);
                  setLightbox(true);
                }}
                variant="dock"
                specimens3d={settings.specimens3d !== false}
                stageActive={!lightbox}
                eyebrow={tutorialActive ? "WARM-UP · 1/1" : undefined}
                title={promptName}
                canPlayCall={canPlayCall}
                onPlayCall={playCall}
              />
            </div>
          </aside>
        </div>
      )}

      {showFieldDock && (
        <div
          data-testid="field-dock"
          className={`play-bottom-dock pointer-events-auto text-[length:var(--text-xs)] text-[var(--ink-primary)] ${
            isMobile ? "play-bottom-dock-mobile" : ""
          }`}
        >
          {revealed && currentGuess && reveal && !isMobile && (
            <div className="text-left">
              <p className={`tnum font-serif text-4xl text-white ${celebrationClass}`}>
                <ScoreCountUp value={currentGuess.percent} />
                <span className="ml-2 text-xl text-[var(--accent-emerald)]">
                  +<ScoreCountUp value={currentGuess.points} suffix="" /> pts
                </span>
              </p>
              <p className="mt-1 text-sm italic text-[var(--accent-brass)]">{naturalistOneLiner(currentGuess.percent)}</p>
              {audioFirst && displaySongCredit && songAttributionUrl ? (
                <a
                  href={songAttributionUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 block text-[11px] tracking-[0.04em] text-[#c5d2cb] underline-offset-2 hover:underline"
                >
                  {displaySongCredit}
                </a>
              ) : audioFirst && displaySongCredit ? (
                <p className="mt-2 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{displaySongCredit}</p>
              ) : null}
              <p className="mt-1 text-sm text-[#eef3ee]">{revealTakeaway(species.whyHere)}</p>
              {forcesOnReveal && (
                <div className="mt-3">
                  <EarthForceCallout
                    species={species}
                    scope={forcesScope}
                    onScopeChange={(scope) => {
                      setForcesScope(scope);
                      setForcesFocus(scope === "all" ? "all" : forceCategoryForDriver(speciesDriver.driverId) ?? "all");
                      writeEarthForcesPreference(true);
                    }}
                  />
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-expanded={noteOpen}
                  aria-controls="field-note-panel"
                  onClick={() => setNoteOpen((value) => !value)}
                  className="btn-ghost inline-flex h-10 items-center rounded-xl px-3 text-sm"
                >
                  Field Note {noteOpen ? "↑" : "↓"}
                </button>
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex h-10 items-center rounded-xl px-4 text-sm"
                >
                  {tutorialActive ? "Start Daily 5 →" : roundIndex >= puzzle.rounds.length - 1 ? "See Score →" : "Next Round →"}
                </button>
              </div>
              <div
                id="field-note-panel"
                hidden={!noteOpen}
                className="field-note-drawer mt-3 max-h-40 overflow-auto rounded-xl border border-white/10 p-3 text-sm text-[var(--ink-secondary)]"
              >
                <FieldNoteBody species={species} onLearnMore={() => setGuideOpen(true)} compactHeader />
              </div>
            </div>
          )}
          <div
            data-testid="hud-pill-bar"
            className="hud-pill-bar flex w-full flex-nowrap items-center justify-center gap-2"
          >
            {!revealed && !finished && (
              <button
                type="button"
                data-testid="play-hints-button"
                data-play-overlay-toggle="hints"
                aria-expanded={hintsOpen}
                aria-label="Hints"
                className={dockBtn}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={toggleHints}
              >
                Hints
              </button>
            )}
            <button
              type="button"
              aria-pressed={latLines}
              aria-label="Latitude"
              className={dockBtn}
              onClick={() => writeLatLinesPreference(!latLines)}
            >
              Latitude
            </button>
            {revealed && !finished && (
              <button
                type="button"
                aria-pressed={earthForcesPref}
                aria-label="Earth forces overlay"
                className={dockBtn}
                onClick={cycleEarthForces}
              >
                Forces
              </button>
            )}
            <div className="relative">
              <button
                type="button"
                data-testid="play-settings-button"
                data-play-overlay-toggle="settings"
                aria-expanded={settingsOpen}
                aria-label="Globe settings"
                className={dockBtn}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={toggleSettings}
              >
                Settings
              </button>
            </div>
          </div>
          <GlobeSettings
            open={settingsOpen}
            settings={settings}
            onChange={(next) => persistSettings(next)}
            onClose={() => setSettingsOpen(false)}
            placement="above"
            variant={isMobile ? "sheet" : "popover"}
          />
        </div>
      )}

      {!isMobile && hintsOpen && !revealed && !finished && (
        <div data-testid="hint-panel" className="hud-panel play-dock-offset absolute right-4 z-50 w-[min(92vw,320px)] rounded-2xl p-3 text-left">
          <div className="flex items-center justify-between gap-3">
            <p className="font-serif text-lg text-white">Hints</p>
            <button
              type="button"
              aria-label="Close hints"
              onClick={() => setHintsOpen(false)}
              className="btn-ghost inline-flex h-11 min-h-11 w-11 min-w-11 cursor-pointer items-center justify-center rounded-full text-lg"
            >
              ×
            </button>
          </div>
          {deductionHints >= 1 && (
            <p className="mt-2 text-sm text-[var(--ink-primary)]">{habitatElevationHint(species)}</p>
          )}
          {deductionHints >= 2 && (
            <p className="mt-2 text-sm text-[var(--accent-brass)]">Earth Force · {speciesDriver.label}</p>
          )}
          {deductionHints < MAX_DEDUCTION_HINTS && (
            <button
              type="button"
              className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm"
              onClick={() => setDeductionHints((value) => Math.min(MAX_DEDUCTION_HINTS, value + 1))}
            >
              {deductionHints === 0 ? "Habitat hint (−10 pts)" : "Earth Force hint (−15 pts)"}
            </button>
          )}
        </div>
      )}

      {isMobile && !revealed && !finished && (
        <PlayHintsSheet
          open={hintsOpen}
          deductionHints={deductionHints}
          maxHints={MAX_DEDUCTION_HINTS}
          habitatHint={habitatElevationHint(species)}
          earthForceLabel={speciesDriver.label}
          onRevealHint={() => setDeductionHints((value) => Math.min(MAX_DEDUCTION_HINTS, value + 1))}
          onClose={() => setHintsOpen(false)}
        />
      )}

      {isMobile && mobileGlobeStep && !(audioFirst && !revealed) && (
        <p
          className={`hud-panel play-prompt-pill pointer-events-none absolute left-1/2 z-20 w-max max-w-[92vw] -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs tracking-[0.04em] text-[var(--ink-primary)] transition-opacity duration-500 ${
            hintVisible && !runStarted && !revealed ? "opacity-100" : "opacity-0"
          }`}
        >
          {tapToConfirm ? "Drop a pin, then lock in your guess" : "Tap where you think it lives"}
        </p>
      )}

      {audioFirst && !revealed && !(tapToConfirm && pending) && (
        <div className="hud-panel play-dock-offset absolute left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl p-3 md:p-4">
          <div className="flex flex-nowrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={photoHint}
              onClick={() => setPhotoHint(true)}
              className="inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-full border border-white/15 px-3 py-2 text-xs text-[#eef3ee] disabled:opacity-50"
            >
              Photo Hint (−15 pts)
            </button>
          </div>
          {displaySongCredit && songAttributionUrl ? (
            <a
              href={songAttributionUrl}
              target="_blank"
              rel="noreferrer"
              title={displaySongCredit}
              aria-label={displaySongCredit}
              className="mt-2 block text-[11px] tracking-[0.04em] text-[#c5d2cb] underline-offset-2 hover:underline"
            >
              {displaySongCredit}
            </a>
          ) : displaySongCredit ? (
            <p className="mt-2 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{displaySongCredit}</p>
          ) : null}
        </div>
      )}

      {tapToConfirm && pending && !revealed && (
        <button
          type="button"
          onClick={() => commitGuess(pending, true)}
          className="play-dock-offset absolute left-1/2 z-10 inline-flex min-h-11 -translate-x-1/2 items-center whitespace-nowrap rounded-full bg-[#e6a84c] px-6 py-3 text-sm font-semibold text-[#1a1408] shadow-[0_10px_28px_rgba(230,168,76,0.35)]"
        >
          Lock In Guess
        </button>
      )}


      {isMobile && revealed && !finished && currentGuess && reveal && (
        <div
          id="field-note-panel"
          className={`field-note-sheet fixed z-40 flex flex-col border border-white/12 bg-[var(--surface-card)] shadow-[0_-18px_50px_rgba(0,0,0,0.45)] ${
            sheetPeek
              ? "is-peek pointer-events-auto inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] rounded-2xl border border-white/12 p-4"
              : sheetExpanded || sheet.state === "dragging"
                ? "is-open inset-x-0 bottom-0 rounded-t-[20px] pb-[max(8px,env(safe-area-inset-bottom))] pointer-events-auto max-h-[68dvh]"
                : "pointer-events-none inset-x-0 bottom-0"
          }`}
          role={sheetExpanded ? "dialog" : undefined}
          aria-modal={sheetExpanded ? true : undefined}
          aria-labelledby={sheetExpanded ? "mobile-field-note-title" : undefined}
          aria-hidden={!revealed}
        >
          <div
            className={`flex cursor-grab items-center justify-center touch-none ${sheetPeek ? "h-4" : "min-h-11"}`}
            onPointerDown={(event) => onSheetPointerDown(sheetPeek ? "peek" : "handle", event)}
            onPointerMove={onSheetPointerMove}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={() => applySheet({ type: "POINTER_CANCEL" })}
          >
            <button
              type="button"
              aria-expanded={!sheetPeek}
              aria-controls="field-note-panel"
              aria-label={sheetPeek ? "Expand Field Note" : "Collapse Field Note to peek at the globe"}
              className={`flex w-full items-center justify-center ${sheetPeek ? "h-4" : "h-11"}`}
              onClick={() => applySheet({ type: "TAP_HANDLE" })}
            >
              <span className="h-1 w-9 rounded-full bg-white/30" />
            </button>
          </div>

          {sheetPeek ? (
            <div
              className="flex flex-col gap-3"
              onPointerDown={(event) => onSheetPointerDown("peek", event)}
              onPointerMove={onSheetPointerMove}
              onPointerUp={onSheetPointerUp}
            >
              {forcesOnReveal && (
                <EarthForceCallout
                  species={species}
                  scope={forcesScope}
                  onScopeChange={(scope) => {
                    setForcesScope(scope);
                    setForcesFocus(scope === "all" ? "all" : forceCategoryForDriver(speciesDriver.driverId) ?? "all");
                    writeEarthForcesPreference(true);
                  }}
                />
              )}
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="tnum font-serif text-[22px] leading-none text-white">
                    {currentGuess.percent}%
                    <span className="ml-2 text-[13px] tabular text-[var(--accent-emerald)]">+{currentGuess.points} pts</span>
                  </p>
                  {audioFirst && displaySongCredit ? (
                    <p className="mt-1 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{displaySongCredit}</p>
                  ) : null}
                  <button
                    type="button"
                    aria-expanded={false}
                    aria-controls="field-note-panel"
                    className="inline-flex min-h-11 items-center text-[13px] text-[var(--accent-brass)]"
                    onClick={() => applySheet({ type: "TAP_EXPAND" })}
                  >
                    Expand Note ↑
                  </button>
                </div>
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex h-10 min-w-[132px] items-center justify-center rounded-xl px-3 text-sm"
                >
                  {tutorialActive ? "Start Daily 5 →" : roundIndex >= puzzle.rounds.length - 1 ? "See Score →" : "Next Round →"}
                </button>
              </div>
              <div
                data-testid="hud-pill-bar"
                className="hud-pill-bar flex w-full flex-nowrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  aria-pressed={latLines}
                  aria-label="Latitude"
                  className={dockBtn}
                  onClick={() => writeLatLinesPreference(!latLines)}
                >
                  Latitude
                </button>
                <button
                  type="button"
                  aria-pressed={earthForcesPref}
                  aria-label="Earth forces overlay"
                  className={dockBtn}
                  onClick={cycleEarthForces}
                >
                  Forces
                </button>
                <div className="relative">
                  <button
                    type="button"
                    data-testid="play-settings-button"
                    data-play-overlay-toggle="settings"
                    aria-expanded={settingsOpen}
                    aria-label="Globe settings"
                    className={dockBtn}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={toggleSettings}
                  >
                    Settings
                  </button>
                </div>
              </div>
              <GlobeSettings
                open={settingsOpen}
                settings={settings}
                onChange={(next) => persistSettings(next)}
                onClose={() => setSettingsOpen(false)}
                placement="above"
                variant="sheet"
              />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 px-4 pb-2">
                <p id="mobile-field-note-title" className="font-serif text-xl text-white">Field Note</p>
                <button
                  type="button"
                  onClick={() => applySheet({ type: "TAP_PEEK" })}
                  className="btn-ghost inline-flex min-h-11 items-center rounded-full px-3 text-sm"
                >
                  Peek Globe ↓
                </button>
              </div>
              <div
                className="min-h-0 flex-1 overflow-auto px-4 pb-3 text-left text-sm text-[var(--ink-secondary)]"
                style={{ overscrollBehavior: "contain", touchAction: "pan-y" }}
                onPointerDown={(event) => onSheetPointerDown("body", event)}
                onPointerMove={onSheetPointerMove}
                onPointerUp={onSheetPointerUp}
              >
                <FieldNoteBody species={species} onLearnMore={() => setGuideOpen(true)} />
              </div>
              <div className="flex gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={() => applySheet({ type: "TAP_PEEK" })}
                  className="btn-ghost hud-panel inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-3 py-2 text-sm"
                >
                  Peek Globe ↓
                </button>
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-4 py-2 text-sm"
                >
                  {tutorialActive ? "Start Daily 5 →" : roundIndex >= puzzle.rounds.length - 1 ? "See Score →" : "Next Round →"}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <AccessibleDialog
        open={specimenSheet}
        onClose={() => setSpecimenSheet(false)}
        labelledBy="field-specimen-sheet-title"
        className="relative z-10 w-full max-w-md"
      >
        <div
          data-testid="field-specimen-sheet"
          className="max-h-[90dvh] w-full overflow-auto rounded-2xl border border-[#e8e3d5]/12 bg-[var(--surface-card)] p-4"
        >
          <h2 id="field-specimen-sheet-title" className="sr-only">
            {species.commonName} field specimen
          </h2>
          <FieldSpecimenCard
            species={species}
            showPhoto={!audioFirst || photoHint || revealed}
            playingSong={playingSong}
            onInspectPhoto={() => {
              setSpecimenSheet(false);
              setLightbox(true);
            }}
            variant="sheet"
            specimens3d={settings.specimens3d !== false}
            stageActive={!lightbox}
            hideInspectBadge
            canPlayCall={canPlayCall}
            onPlayCall={playCall}
          />
          <button
            type="button"
            onClick={() => setSpecimenSheet(false)}
            className="btn-ghost mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full px-4 text-sm"
          >
            Close
          </button>
        </div>
      </AccessibleDialog>

      <AccessibleDialog
        open={lightbox}
        onClose={() => setLightbox(false)}
        labelledBy="photo-lightbox-title"
        className="relative z-10 flex max-h-[100dvh] w-full max-w-5xl flex-col items-center"
      >
          <figure className="flex max-h-[100dvh] w-full max-w-5xl flex-col items-center">
            <h2 id="photo-lightbox-title" className="sr-only">{species.commonName} photo</h2>
            {species.media.model3dUrl && settings.specimens3d !== false && (!audioFirst || photoHint || revealed) ? (
              <div className="w-full max-w-3xl overflow-hidden rounded-2xl">
                <LazySpecimenViewer3D
                  speciesId={species.id}
                  modelUrl={species.media.model3dUrl}
                  photoUrl={species.media.photoUrl}
                  commonName={species.commonName}
                  inspect
                  enabled
                  onInspect={() => setLightbox(false)}
                />
              </div>
            ) : (
            <SpecimenImage
              src={species.media.photoUrl}
              alt={species.commonName}
              className="max-h-[82dvh] w-full rounded-2xl object-contain"
            />
            )}
            <figcaption className="mt-3 max-w-2xl text-center text-xs tracking-[0.04em] text-[var(--ink-secondary)]">
              {species.commonName} · {species.media.photoCredit}
              {species.media.photoLicense ? ` · ${species.media.photoLicense}` : ""}
            </figcaption>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setLightbox(false)}
              className="btn-ghost mt-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-4 text-sm"
            >
              Close
            </button>
          </figure>
      </AccessibleDialog>

      {latLines && !mobileDossier && !isMobile && (
        <div
          data-testid="lat-guide-chip"
          className={`pointer-events-none absolute z-10 max-w-[min(70vw,16rem)] truncate rounded-full bg-[rgba(11,22,27,0.82)] px-3 py-1 text-[11px] text-[#eef3ee] ${
            isMobile ? "left-3 top-2" : "left-3 play-dock-offset"
          }`}
        >
          0° Equator
        </div>
      )}

      </main>

      {reviewingComplete && (
        <div
          data-testid="completed-run-bar"
          className="safe-hud-bottom pointer-events-auto absolute inset-x-3 z-30 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/12 bg-[rgba(11,22,27,0.92)] px-3 py-3 text-sm text-[var(--ink-primary)] shadow-[0_12px_40px_rgba(0,0,0,0.45)] md:inset-x-auto md:left-1/2 md:w-[min(92vw,28rem)] md:-translate-x-1/2"
        >
          <p className="min-w-0 flex-1 text-center text-[var(--ink-secondary)] md:text-left">
            {mode === "pack" ? "Pack saved" : mode === "challenge" ? "Challenge saved" : "Daily 5 saved"}
            {finished ? ` · ${finished.totalScore}` : ""}
          </p>
          <button
            type="button"
            data-testid="view-score-card"
            className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
            onClick={() => setScorecardOpen(true)}
          >
            View Score Card
          </button>
          <Link href="/" className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm">
            Home
          </Link>
        </div>
      )}

      {scorecardVisible && mode === "pack" && pack && finished && (
        <PackSummary
          result={finished}
          slug={pack.slug as PackSlug}
          stats={loadPackStats()[pack.slug]}
          completedToday={Object.entries(loadPackStats())
            .filter(([, stat]) => stat.completedDates.includes(date))
            .map(([slug]) => slug as PackSlug)}
          onToast={setToast}
          onClose={dismissScorecard}
        />
      )}

      {scorecardVisible && mode === "challenge" && challenge && finished && (
        <VersusScoreCard
          result={finished}
          challenge={challenge}
          onClose={dismissScorecard}
          onInspect={(index) => {
            setFinished(null);
            setScorecardOpen(false);
            setRoundIndex(index);
            const guess = finished.guesses[index];
            if (!guess) return;
            setGuesses(finished.guesses);
            setPending(guess.tap);
            setRevealed(true);
            setNoteOpen(true);
          }}
          onRematch={() => {
            const token = buildRematchToken({
              catalogIds: SPECIES_CATALOG.map((item) => item.id),
              previousSpeciesIds: finished.guesses.map((guess) => guess.speciesId),
              roundScores: finished.guesses.map((guess) => guess.percent),
              totalScore: finished.totalScore,
              nonce: Date.now(),
            });
            void shareChallengeLink(token).then((outcome) => {
              if (outcome === "copied") {
                setToast(CHALLENGE_COPIED_TOAST);
                window.setTimeout(() => setToast(null), 1800);
              }
              if (outcome === "shared") {
                setToast("Challenge shared");
                window.setTimeout(() => setToast(null), 1800);
              }
            });
          }}
        />
      )}

      {scorecardVisible && mode !== "pack" && mode !== "challenge" && finished && (
        <ScoreCard
          result={finished}
          shareText={formatShareCard(finished).text}
          onClose={dismissScorecard}
          onInspect={(index) => {
            setFinished(null);
            setScorecardOpen(false);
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

      <PlayNavMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      {tutorialPhase === "offer" && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="topo-card w-full max-w-md rounded-[28px] p-5">
            <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">WARM-UP · 1/1</p>
            <h2 className="play-species-name font-serif mt-1 text-white">Galápagos Marine Iguana</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              One unscored round teaches range scoring and Earth Forces in about ten seconds, then Daily 5 begins.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
                onClick={() => {
                  setTutorialPhase("active");
                  setGuesses([]);
                  setPending(null);
                  setRevealed(false);
                }}
              >
                Start warm-up
              </button>
              <button
                type="button"
                className="btn-ghost inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
                onClick={() => {
                  markTutorialDone();
                  setTutorialPhase("idle");
                }}
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
