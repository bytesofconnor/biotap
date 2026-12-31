"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePlayerStore } from "@/lib/player-store";
import { AcousticBadge } from "@/components/AcousticBadge";
import { ChallengeError } from "@/components/ChallengeError";
import { DriverBadge } from "@/components/DriverBadge";
import { EarthForceCallout } from "@/components/EarthForceCallout";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { ArchiveDateNotice } from "@/components/ArchiveDateNotice";
import { FieldGuideModal } from "@/components/FieldGuideModal";
import { useFieldToast } from "@/components/field/fieldToast";
import { FieldSpecimenCard } from "@/components/FieldSpecimenCard";
import { specimenPreviewQueue } from "@/data/specimenModels";
import { prefetchSpecimenViewer } from "@/lib/prefetchSpecimenViewer";
import { prefetchSpecimenModel, prefetchUpcomingSpecimenModels } from "@/lib/specimenModelCache";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { GlobeSettings } from "@/components/GlobeSettings";
import { PackSummary } from "@/components/PackSummary";
import { PlayHintsSheet } from "@/components/PlayHintsSheet";
import { PlayNavMenu } from "@/components/PlayNavMenu";
import { PlayTopBar } from "@/components/PlayTopBar";
import { ScoreCard } from "@/components/ScoreCard";
import { VersusScoreCard } from "@/components/VersusScoreCard";
import { WhyHereBeat } from "@/components/WhyHereBeat";
import {
  INITIAL_SHEET,
  isSheetDetent,
  reduceSheet,
  sheetDetentHeights,
  type SheetDetent,
  type SheetMachine,
} from "@/components/fieldNoteSheet.machine";
import { getPack, isPackSlug, type PackSlug } from "@/content/practicePacks";
import { RevealOutcome } from "@/components/RevealOutcome";
import { SpecimenInspectStage } from "@/components/specimen/SpecimenInspectStage";
import { SpecimenImage } from "@/components/SpecimenImage";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { safeExternalHref } from "@/lib/safeUrl";
import { REALM_LOOKUP, SPECIES_BY_ID, SPECIES_CATALOG, getSpecies } from "@/data";
import {
  dailyDateIssue,
  findDailyHistoryRun,
  formatArchiveDayLabel,
  shouldApplyLiveStreak,
  shouldPersistFinishedRun,
} from "@/domain/archive";
import { discoverSpecies } from "@/domain/atlas";
import {
  applyStreak,
  buildDailyPuzzle,
  hashString,
  mulberry32,
  puzzleNumberForDate,
  todayIso,
} from "@/domain/daily";
import { nearestPointOnRange } from "@/domain/geo";
import { getRevealFeedback } from "@/domain/reveal-feedback";
import { speciesHabitatHook } from "@/domain/reveal-copy";
import { habitatElevationHint, MAX_DEDUCTION_HINTS } from "@/domain/hints";
import {
  initialsForName,
  sampleGroupPeerRuns,
  spreadOverlappingPins,
  visibleGroupPins,
} from "@/domain/groupPins";
import { DAILY_MULTIPLIERS, formatKm, scoreGuess, toRoundGuess, totalScore } from "@/domain/scoring";
import { resolveTapToConfirm } from "@/domain/tap-mode";
import type { DailyPuzzle, GameMode, LngLat, RoundGuess, RunResult, Species, WhyHereOutcome } from "@/domain/types";
import { buildWhyHereRound, gradeWhyHereChoice } from "@/domain/whyHereQuiz";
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
  loadRuns,
  loadStats,
  persistAtlasRemote,
  persistRunRemote,
  flushRunRetryQueue,
  flushAtlasRetryQueue,
  saveAtlas,
  saveSettings,
  saveStats,
  upsertRun,
  type PlayerSettings,
} from "@/lib/storage";
import { liveConvexReadable } from "@/lib/convexLive";
import { flushModeRunRetryQueue } from "@/lib/convexModeRuns";
import { fetchSpeciesStats, revealCopyForStats } from "@/lib/convexSpeciesStats";
import {
  clearPlaySession,
  loadPlaySession,
  savePlaySession,
  sessionFitsRounds,
  sessionMatches,
  type MobilePlayPhase,
} from "@/lib/playSession";
import { isTutorialDone, markTutorialDone, TUTORIAL_SPECIES_ID } from "@/lib/tutorial";

function forcesOnRevealSafe(
  revealed: boolean,
  finished: RunResult | null,
  earthForcesPref: boolean,
  forcesScope: "species" | "all",
): boolean {
  return Boolean(revealed && !finished && earthForcesPref && forcesScope === "species");
}

type Props = {
  modeParam?: string;
  dateParam?: string;
  packParam?: string;
  replayParam?: string;
  challengeParam?: string;
  specimenParam?: string;
};

function resolveMode(
  modeParam: string | undefined,
  date: string,
  packParam?: string,
  challengeParam?: string,
): GameMode {
  if (challengeParam) return "challenge";
  if (packParam && isPackSlug(packParam)) return "pack";
  if (modeParam === "birds") return "birds";
  if (modeParam === "endless") return "endless";
  if (date !== todayIso()) return "archive";
  return "daily";
}

function existingDailyOrArchiveRun(date: string, mode: GameMode) {
  if (mode === "birds") return findRunSafe(date, "birds");
  if (mode === "daily" || mode === "archive") return findDailyHistoryRun(loadRuns(), date);
  return undefined;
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

function FieldNoteBody({
  species,
  onLearnMore,
  compactHeader = false,
  omitDriver = false,
}: {
  species: Species;
  onLearnMore?: () => void;
  compactHeader?: boolean;
  omitDriver?: boolean;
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
          {!omitDriver && <DriverBadge driver={driver} showWhy onLearnMore={onLearnMore} />}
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
  const { showToast } = useFieldToast();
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
  const guardArchiveDate =
    Boolean(dateParam) &&
    (modeParam ?? undefined) !== "birds" &&
    !(packParam ?? undefined) &&
    !(challengeParam ?? undefined) &&
    !(specimenParam ?? undefined);
  const dateIssue = guardArchiveDate && dateParam ? dailyDateIssue(dateParam, today) : null;
  const date = dateParam && !dateIssue ? dateParam : today;
  const challengeState = readChallenge(challengeParam);
  const challenge = challengeState.payload;
  const mode = resolveMode(modeParam ?? undefined, date, packParam ?? undefined, challengeParam ?? undefined);
  const savedDailyRun = existingDailyOrArchiveRun(date, mode);
  const practiceReplay = replayParam === "1" && Boolean(savedDailyRun) && (mode === "daily" || mode === "archive" || mode === "birds");
  const pack = packParam && isPackSlug(packParam) ? getPack(packParam) : undefined;
  // Birds Mode shows the specimen by default. Only a dedicated by-ear pack
  // (Birdsong Masters) still hides the photo/3D model until a photo hint.
  const listenFirst = mode === "birds" || Boolean(pack?.audioFirst);
  const hideSpecimenVisuals = Boolean(pack?.audioFirst);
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
    if (!specimenPreview && (mode === "daily" || mode === "birds" || mode === "archive") && !practiceReplay) {
      const existing = savedDailyRun;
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
        replay: practiceReplay,
      }) &&
      sessionFitsRounds(session, puzzle.rounds)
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
    practiceReplay,
    puzzle.rounds,
    savedDailyRun,
    specimenParam,
    specimenPreview,
  ]);

  const [roundIndex, setRoundIndex] = useState(boot.roundIndex);
  const [guesses, setGuesses] = useState<RoundGuess[]>(boot.guesses);
  const [pending, setPending] = useState<LngLat | null>(boot.pending);
  const [revealed, setRevealed] = useState(boot.revealed);
  const bootGuess = boot.guesses[boot.roundIndex];
  const [beat2Open, setBeat2Open] = useState(
    Boolean(boot.revealed && bootGuess && bootGuess.whyHereOutcome == null && !boot.finished),
  );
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
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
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
  const latLines = useSyncExternalStore(subscribeLatLines, readLatLinesPreference, () => true);
  const earthForcesPref = useSyncExternalStore(subscribeEarthForces, readEarthForcesPreference, () => false);
  const [forcesFocus, setForcesFocus] = useState<ForcesFocus>("all");
  const [forcesScope, setForcesScope] = useState<"species" | "all">("species");
  const [sheet, setSheet] = useState<SheetMachine>(() =>
    boot.revealed ? reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true }) : INITIAL_SHEET,
  );
  const lastSheetRef = useRef<SheetDetent>("peek");
  const [forceFrameNonce, setForceFrameNonce] = useState(0);
  const fieldDockRef = useRef<HTMLDivElement | null>(null);
  const whyHereCardRef = useRef<HTMLDivElement | null>(null);
  const [desktopDockPad, setDesktopDockPad] = useState(0);
  const [whyHerePad, setWhyHerePad] = useState(0);
  const [communityCopy, setCommunityCopy] = useState<string | null>(null);
  const dragStartY = useRef(0);
  const dragStartT = useRef(0);
  const dragStartHeight = useRef(0);
  const dragArmedRef = useRef(false);
  const sheetRef = useRef<SheetMachine>(
    boot.revealed ? reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true }) : INITIAL_SHEET,
  );
  const sheetHeightRef = useRef(158);
  const [sheetHeight, setSheetHeight] = useState(158);
  const sheetNodeRef = useRef<HTMLDivElement | null>(null);
  const [contentPeekHeight, setContentPeekHeight] = useState<number | null>(null);
  const contentPeekRef = useRef<number | null>(null);
  const [peekOverflow, setPeekOverflow] = useState(false);
  const peekDetentHeight = useCallback(
    (viewport = viewportHeight) => contentPeekRef.current ?? sheetDetentHeights(viewport).peek,
    [viewportHeight],
  );
  const [sheetDragging, setSheetDragging] = useState(false);
  /** Mobile dock clearance under mini/peek sheets (px). */
  const MOBILE_DOCK_CLEARANCE = 72;
  const songTimerRef = useRef<number>(0);
  const [runStarted, setRunStarted] = useState(boot.runStarted);
  const [hintVisible, setHintVisible] = useState(!boot.runStarted);
  const nextRoundRef = useRef<() => void>(() => {});
  const playSongRef = useRef<() => void>(() => {});

  useEffect(() => {
    void flushRunRetryQueue();
    void flushAtlasRetryQueue();
    void flushModeRunRetryQueue();
  }, []);

  const livePeerKey = `${date}:${mode}:${roundIndex}`;
  const livePeerPins =
    revealed && livePeerState?.key === livePeerKey ? livePeerState.pins : [];
  const localGroups = useSyncExternalStore(subscribeLocalGroups, loadLocalGroups, () => EMPTY_LOCAL_GROUPS);

  useEffect(() => {
    if (!revealed || !liveConvexReadable()) return;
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
  const baseSheetDetents = sheetDetentHeights(viewportHeight);
  const sheetDetents = {
    peek: contentPeekHeight ?? baseSheetDetents.peek,
    expanded: baseSheetDetents.expanded,
  };
  const applySheet = (event: Parameters<typeof reduceSheet>[1]) => {
    const next = reduceSheet(sheetRef.current, event);
    sheetRef.current = next;
    setSheet(next);
    if (isSheetDetent(next.state)) {
      lastSheetRef.current = next.state;
      const nextHeight = next.state === "peek" ? peekDetentHeight() : sheetDetentHeights(viewportHeight).expanded;
      sheetHeightRef.current = nextHeight;
      setSheetHeight(nextHeight);
    }
  };

  const round = puzzle.rounds[roundIndex];
  const tutorialActive = tutorialPhase === "active";
  // Prefer a saved guess species so a completed pre-switch Daily can still be
  // inspected without mixing old rounds with today's 3D-only puzzle.
  const guessedSpeciesId = !tutorialActive ? guesses[roundIndex]?.speciesId : undefined;
  const species = tutorialActive
    ? getSpecies(TUTORIAL_SPECIES_ID)
    : guessedSpeciesId
      ? getSpecies(guessedSpeciesId)
      : round
        ? getSpecies(round.speciesId)
        : null;
  useEffect(() => {
    if (!revealed || !species?.id || !liveConvexReadable()) return;
    let cancelled = false;
    void fetchSpeciesStats([species.id]).then((rows) => {
      if (cancelled) return;
      setCommunityCopy(revealCopyForStats(rows[0]));
    });
    return () => {
      cancelled = true;
    };
  }, [revealed, species?.id]);
  const currentGuess = guesses[roundIndex] ?? null;
  const score = totalScore(guesses);
  const reveal = currentGuess
    ? getRevealFeedback(currentGuess.percent, currentGuess.distanceKm, currentGuess.tap, species?.range)
    : null;

  useEffect(() => {
    const sync = () => {
      setViewportWidth(window.innerWidth);
      const nextHeight = Math.round(window.visualViewport?.height ?? window.innerHeight);
      setViewportHeight(nextHeight);
      if (isSheetDetent(sheetRef.current.state)) {
        const snapped =
          sheetRef.current.state === "peek" ? peekDetentHeight(nextHeight) : sheetDetentHeights(nextHeight).expanded;
        sheetHeightRef.current = snapped;
        setSheetHeight(snapped);
      }
    };
    sync();
    window.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("resize", sync);
    return () => {
      window.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("resize", sync);
    };
  }, [peekDetentHeight]);

  useEffect(() => {
    if (finished || tutorialActive || tutorialPhase === "offer") return;
    if (mode === "challenge") return;
    savePlaySession({
      date,
      mode,
      packSlug: pack?.slug,
      specimenId: specimenPreview ? specimenParam : undefined,
      challenge: challengeParam,
      replay: practiceReplay,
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
    practiceReplay,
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
    prefetchSpecimenViewer();
    const urls = puzzle.rounds.map((item) => getSpecies(item.speciesId).media.model3dUrl);
    const current = puzzle.rounds[roundIndex];
    if (current) void prefetchSpecimenModel(getSpecies(current.speciesId).media.model3dUrl)?.catch(() => undefined);
    prefetchUpcomingSpecimenModels(urls, roundIndex);
  }, [puzzle, roundIndex]);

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
        if (beat2Open) return;
        nextRoundRef.current();
      }
      if ((event.key === "f" || event.key === "F") && revealed && !finished) {
        event.preventDefault();
        if (isMobile) {
          const next = reduceSheet(sheetRef.current, { type: "TAP_HANDLE" });
          sheetRef.current = next;
          setSheet(next);
          if (isSheetDetent(next.state)) {
            lastSheetRef.current = next.state;
            const liveViewport = Math.round(window.visualViewport?.height ?? window.innerHeight);
            const nextHeight = next.state === "peek" ? peekDetentHeight(liveViewport) : sheetDetentHeights(liveViewport).expanded;
            sheetHeightRef.current = nextHeight;
            setSheetHeight(nextHeight);
          }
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
      if ((event.key === "r" || event.key === "R") && listenFirst && !revealed && !finished) {
        event.preventDefault();
        playSongRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, finished, mode, lightbox, specimenSheet, noteOpen, guideOpen, settingsOpen, hintsOpen, listenFirst, isMobile, latLines, earthForcesPref, forcesFocus, species, beat2Open, peekDetentHeight]);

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
    const usedPhotoHint = hideSpecimenVisuals && photoHint;
    const breakdown = scoreGuess({
      tap,
      species,
      multiplier: round.multiplier,
      usedPhotoHint,
      usedDeductionHints: deductionHints,
      realms: REALM_LOOKUP,
    });
    const guess = toRoundGuess(species.id, tap, usedPhotoHint, breakdown, deductionHints);
    const nextGuesses = [...guesses, guess];
    setGuesses(nextGuesses);
    setPending(tap);
    setRevealed(true);
    setBeat2Open(!tutorialActive);
    setMobilePhase("globe");
    const preferPeek =
      viewportWidth < 768 && !(roundIndex > 0 && lastSheetRef.current === "expanded");
    const nextSheet = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek });
    sheetRef.current = nextSheet;
    setSheet(nextSheet);
    if (isSheetDetent(nextSheet.state)) {
      lastSheetRef.current = nextSheet.state;
      const nextHeight =
        nextSheet.state === "peek" ? peekDetentHeight() : sheetDetentHeights(viewportHeight).expanded;
      sheetHeightRef.current = nextHeight;
      setSheetHeight(nextHeight);
    }
    setNoteOpen(isMobile && nextSheet.state === "expanded");
    if (earthForcesPref) {
      const category = forceCategoryForDriver(driverForSpecies(species).driverId);
      setForcesScope("species");
      setForcesFocus(category ?? "all");
    }
    const feedback = getRevealFeedback(guess.percent, guess.distanceKm, guess.tap, species.range);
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
      guesses: finalGuesses.map((guess) =>
        guess.whyHereOutcome ? guess : { ...guess, whyHereOutcome: "skipped" as const },
      ),
      totalScore: totalScore(finalGuesses),
      maxScore: 1000,
      perfects: finalGuesses.filter((guess) => guess.percent >= 95).length,
      completedAt: new Date().toISOString(),
    };
    if (shouldPersistFinishedRun(practiceReplay)) {
      upsertRun(result);
      void persistRunRemote(result);
      const stats = loadStats();
      const applyLiveStreak = shouldApplyLiveStreak(mode, date, today, practiceReplay);
      const streak = applyLiveStreak || mode === "birds" ? applyStreak(stats.streak, date) : stats.streak;
      if (mode !== "pack" && mode !== "challenge" && !specimenPreview) {
        saveStats({
          streak: applyLiveStreak ? streak : stats.streak,
          totalRuns: stats.totalRuns + 1,
          totalPerfects: stats.totalPerfects + result.perfects,
          bestDailyScore:
            mode === "daily" || mode === "archive"
              ? Math.max(stats.bestDailyScore, result.totalScore)
              : stats.bestDailyScore,
          birdsRuns: mode === "birds" ? stats.birdsRuns + 1 : stats.birdsRuns,
        });
      }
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
    setBeat2Open(false);
    setNoteOpen(false);
    setMobilePhase("globe");
  };

  const finishTutorial = () => {
    markTutorialDone();
    setTutorialPhase("idle");
    setGuesses([]);
    setPending(null);
    setRevealed(false);
    setBeat2Open(false);
    setForceFrameNonce(0);
    setPhotoHint(false);
    setDeductionHints(0);
    setHintsOpen(false);
    setNoteOpen(false);
    setSpecimenSheet(false);
    setMobilePhase("dossier");
    setRunStarted(false);
    setHintVisible(true);
    sheetRef.current = INITIAL_SHEET;
    setSheet(INITIAL_SHEET);
  };

  const recordWhyHereOutcome = (outcome: WhyHereOutcome) => {
    setGuesses((current) =>
      current.map((guess, index) => (index === roundIndex ? { ...guess, whyHereOutcome: outcome } : guess)),
    );
  };

  const closeWhyHereBeat = (outcome: WhyHereOutcome) => {
    recordWhyHereOutcome(outcome);
    setBeat2Open(false);
  };

  const nextRound = () => {
    if (beat2Open && !guesses[roundIndex]?.whyHereOutcome) return;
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
    setBeat2Open(false);
    setForceFrameNonce(0);
    setPhotoHint(false);
    setDeductionHints(0);
    setHintsOpen(false);
    setNoteOpen(false);
    setSpecimenSheet(false);
    setMobilePhase("dossier");
    const hidden = reduceSheet(sheetRef.current, { type: "NEXT_ROUND" });
    sheetRef.current = hidden;
    setSheet(hidden);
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
      setSongAttributionUrl(safeExternalHref(playback.attributionUrl));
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
      setForceFrameNonce((value) => value + 1);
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
  const flyTarget = useMemo(
    () =>
      revealed && pending && species
        ? { pin: pending, range: species.range, percent: currentGuess?.percent ?? 0 }
        : null,
    [revealed, pending, species, currentGuess?.percent],
  );
  const forceFrame = useMemo(() => {
    if (!species || !forcesOnRevealSafe(revealed, finished, earthForcesPref, forcesScope)) return null;
    const force = primaryForceForSpecies(species);
    return { range: species.range, points: force?.points ?? [] };
  }, [species, revealed, finished, earthForcesPref, forcesScope]);

  const whyHereRound = useMemo(() => {
    if (!species) return null;
    return buildWhyHereRound({
      species,
      date: specimenPreview || mode === "pack" || mode === "endless" || mode === "challenge" ? undefined : date,
      mode,
      insideRange: currentGuess?.insideRange,
    });
  }, [species, specimenPreview, mode, date, currentGuess?.insideRange]);
  const currentWhyHereOutcome = currentGuess?.whyHereOutcome ?? null;
  const sheetOpen = isMobile && revealed && !beat2Open && sheet.state !== "hidden";
  const settledSheetDetent: SheetDetent | null = isSheetDetent(sheet.state)
    ? sheet.state
    : sheet.state === "dragging" || sheet.state === "settling"
      ? sheet.from
      : null;
  const midPeekExpanded = (sheetDetents.peek + sheetDetents.expanded) / 2;
  const liveSheetDetent: SheetDetent = sheetHeight <= midPeekExpanded ? "peek" : "expanded";
  const sheetPeek = sheetOpen && liveSheetDetent === "peek";
  const sheetExpanded = sheetOpen && liveSheetDetent === "expanded";
  const sheetPadBottom = sheetExpanded ? 0 : MOBILE_DOCK_CLEARANCE;
  const peekGlobePad = sheetDetents.peek + MOBILE_DOCK_CLEARANCE + 12;
  const whyHereGlobePad = Math.max(whyHerePad, Math.round(viewportHeight * 0.52)) + MOBILE_DOCK_CLEARANCE + 12;
  const settledGlobePad =
    isMobile && revealed && !finished && beat2Open
      ? whyHereGlobePad
      : isMobile && revealed && !finished && settledSheetDetent
        ? peekGlobePad
        : !isMobile && revealed && !finished
          ? desktopDockPad
          : 0;
  const attribBottom =
    isMobile && revealed && !finished && beat2Open
      ? Math.max(whyHerePad, 12) + 10
      : isMobile && revealed && !finished && settledSheetDetent === "peek"
        ? sheetHeight + 18
        : null;

  useLayoutEffect(() => {
    if (!sheetPeek) return;
    const sheet = sheetNodeRef.current;
    if (!sheet) return;
    const handle = sheet.querySelector<HTMLElement>("[data-sheet-handle]");
    const scroll = sheet.querySelector<HTMLElement>("[data-testid='field-note-peek-scroll']");
    const footer = sheet.querySelector<HTMLElement>("[data-testid='field-note-peek-footer']");
    if (!handle || !scroll || !footer) return;

    const measure = () => {
      const styles = getComputedStyle(sheet);
      const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      const body = scroll.querySelector<HTMLElement>("[data-testid='reveal-outcome']");
      const bodyHeight = Math.ceil(body?.getBoundingClientRect().height ?? scroll.scrollHeight);
      const natural = Math.ceil(handle.offsetHeight + bodyHeight + footer.offsetHeight + padY + 8);
      const maxPeek = Math.round(
        Math.min(viewportHeight * 0.58, viewportHeight - 56 - MOBILE_DOCK_CLEARANCE - 12),
      );
      const nextPeek = Math.max(220, Math.min(natural, maxPeek));
      contentPeekRef.current = nextPeek;
      setContentPeekHeight((current) => (current === nextPeek ? current : nextPeek));
      if (sheetRef.current.state === "peek" && Math.abs(sheetHeightRef.current - nextPeek) >= 1) {
        sheetHeightRef.current = nextPeek;
        setSheetHeight(nextPeek);
      }
      setPeekOverflow(bodyHeight > scroll.clientHeight + 1 || natural > maxPeek);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    observer.observe(scroll);
    observer.observe(handle);
    observer.observe(footer);
    const body = scroll.querySelector<HTMLElement>("[data-testid='reveal-outcome']");
    if (body) observer.observe(body);
    return () => observer.disconnect();
  }, [sheetPeek, currentGuess, communityCopy, viewportHeight, viewportWidth, species?.id]);

  const onSheetPointerDown = (
    zone: "handle" | "peek" | "body",
    event: React.PointerEvent<HTMLElement>,
  ) => {
    if (zone === "body") return;
    if ((event.target as HTMLElement).closest("button,a,input")) return;
    dragStartY.current = event.clientY;
    dragStartT.current = performance.now();
    dragStartHeight.current = sheetHeightRef.current;
    dragArmedRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSheetDragging(true);
    const next = reduceSheet(sheetRef.current, { type: "POINTER_DOWN", zone, scrollTop: 0 });
    sheetRef.current = next;
    setSheet(next);
  };

  const onSheetPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const dy = event.clientY - dragStartY.current;
    const dx = event.movementX;
    const scrollTop = event.currentTarget.scrollTop;
    const next = reduceSheet(sheetRef.current, { type: "POINTER_MOVE", dy, dx, scrollTop });
    sheetRef.current = next;
    if (next.state !== sheet.state || next.dragArmed !== sheet.dragArmed) setSheet(next);
    if (next.state === "dragging" && next.dragArmed) {
      dragArmedRef.current = true;
      const clamped = Math.max(
        sheetDetents.peek,
        Math.min(sheetDetents.expanded, dragStartHeight.current - dy),
      );
      if (Math.abs(clamped - sheetHeightRef.current) >= 0.5) {
        sheetHeightRef.current = clamped;
        setSheetHeight(clamped);
      }
    } else if (next.state !== "dragging") {
      dragArmedRef.current = false;
    }
  };

  const onSheetPointerUp = (event: React.PointerEvent<HTMLElement>) => {
    const dy = event.clientY - dragStartY.current;
    const dt = Math.max(1, performance.now() - dragStartT.current);
    const height = sheetHeightRef.current;
    setSheetDragging(false);
    dragArmedRef.current = false;
    const next = reduceSheet(sheetRef.current, {
      type: "POINTER_UP",
      height,
      velocity: dy / dt,
      detents: sheetDetents,
    });
    sheetRef.current = next;
    setSheet(next);
    if (isSheetDetent(next.state)) {
      lastSheetRef.current = next.state;
      const snapped = sheetDetents[next.state];
      sheetHeightRef.current = snapped;
      setSheetHeight(snapped);
    }
  };

  const onSheetPointerCancel = () => {
    setSheetDragging(false);
    dragArmedRef.current = false;
    const next = reduceSheet(sheetRef.current, { type: "POINTER_CANCEL" });
    sheetRef.current = next;
    setSheet(next);
    if (isSheetDetent(next.state)) {
      const snapped = sheetDetents[next.state];
      sheetHeightRef.current = snapped;
      setSheetHeight(snapped);
    }
  };

  useEffect(() => {
    if (isMobile || finished || !revealed) return;
    const dock = fieldDockRef.current;
    if (!dock) return;
    const update = () => {
      const stage = document.querySelector('[data-testid="play-globe-stage"]');
      const stageBottom = stage?.getBoundingClientRect().bottom ?? window.innerHeight;
      const dockTop = dock.getBoundingClientRect().top;
      setDesktopDockPad(Math.max(0, Math.round(stageBottom - dockTop + 12)));
    };
    const frame = window.requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(dock);
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [isMobile, finished, revealed, noteOpen, earthForcesPref, forcesScope, viewportHeight, beat2Open]);

  useEffect(() => {
    if (!beat2Open || finished || !revealed) return;
    const card = whyHereCardRef.current;
    if (!card) return;
    const update = () => setWhyHerePad(Math.round(card.getBoundingClientRect().height));
    const frame = window.requestAnimationFrame(update);
    const observer = new ResizeObserver(update);
    observer.observe(card);
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [beat2Open, finished, revealed, currentWhyHereOutcome, viewportHeight, isMobile]);

  if (challengeParam && challengeState.error) {
    return <ChallengeError message={challengeState.error} />;
  }

  if (dateIssue) {
    return <ArchiveDateNotice issue={dateIssue} />;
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
  const promptName = playSpeciesName(species, tutorialActive);
  const whyHereAnnouncement =
    currentGuess?.whyHereOutcome === "correct"
      ? " Why Here: Field Instinct Earned."
      : currentGuess?.whyHereOutcome === "wrong"
        ? " Why Here: Good Guess — See Why."
        : currentGuess?.whyHereOutcome === "skipped"
          ? " Why Here skipped."
          : revealed
            ? " Why Here? Choose the nature instinct that explains this range."
            : "";
  const announce =
    finished && scorecardOpen
      ? ""
      : finished
        ? `Daily complete. Score ${finished.totalScore} of ${finished.maxScore}.`
      : revealed && currentGuess && reveal
        ? `${currentGuess.percent}% accuracy, ${Math.round(currentGuess.distanceKm).toLocaleString("en-US")} kilometers from nearest native range, plus ${currentGuess.points} points. ${reveal.badge}.${whyHereAnnouncement}`
        : tutorialActive
          ? `Warm-up round: Find ${promptName}. Clues: ${species.fieldHook}.`
          : `Round ${roundIndex + 1} of 5: Find ${species.commonName}. Clues: ${species.fieldHook}.`;
  const scorecardVisible = Boolean(finished && scorecardOpen);
  const reviewingComplete = Boolean(finished && !scorecardOpen);
  const mobileDossier = isMobile && !finished && mobilePhase === "dossier";
  const mobileGlobeStep = isMobile && ((!finished && !mobileDossier) || reviewingComplete);
  const showFieldDock =
    !finished && !mobileDossier && !(isMobile && revealed && sheetExpanded);
  const speciesForce = species ? primaryForceForSpecies(species) : null;
  const showWideSpecimenPanel = isWideDesktop && specimenPanelOpen && !revealed && !finished;
  const showInspectChip = !showWideSpecimenPanel && !isMobile;
  const canPlayCall =
    species.taxon === "Birds" && hasBirdModeRecording(species.id) && !songFailed && !revealed && !finished;
  const specimenVisualsVisible = !hideSpecimenVisuals || photoHint || revealed;
  const songCreditOnGlobe =
    listenFirst &&
    Boolean(displaySongCredit) &&
    ((isMobile && mobileGlobeStep) || (!isMobile && !showWideSpecimenPanel && !specimenDrawerOpen && !specimenSheet));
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

  const playScore = reviewingComplete ? (finished?.totalScore ?? score) : score;
  const playModeLabel =
    mode === "pack" && pack
      ? pack.title
      : mode === "challenge"
        ? "Challenge"
        : null;
  const archiveBanner = practiceReplay
    ? "Practice replay"
    : mode === "archive"
      ? `Archive · ${formatArchiveDayLabel(date)} · #${puzzle.puzzleNumber}`
      : null;
  const mobileSpeciesPill =
    isMobile && mobileGlobeStep ? (
      <button
        type="button"
        data-testid="mobile-species-pill"
        data-specimen-state="compact"
        aria-label={`Review ${promptName} species card`}
        onClick={() => {
          if (reviewingComplete) return;
          setMobilePhase("dossier");
        }}
        className="flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-white/[0.06] px-1.5 py-1 text-left sm:gap-2 sm:px-2"
      >
        <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md border border-white/12 bg-black/30">
          <SpecimenPhoto
            speciesId={species.id}
            src={species.media.photoThumbUrl}
            alt=""
            variant="thumb"
            className="h-full w-full"
          />
        </span>
        <span className="play-species-pill-name min-w-0 flex-1 font-serif text-[13px] leading-tight text-[var(--ink-primary)] sm:text-sm">
          {promptName}
        </span>
        {!reviewingComplete && (
          <span
            data-testid="mobile-species-card-affordance"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </button>
    ) : null;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-[#0b1612]">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      <PlayTopBar
        menuOpen={menuOpen}
        menuMode={isMobile ? "drawer" : "link"}
        onToggleMenu={toggleMenu}
        showGuide={!isMobile || !mobileGlobeStep}
        compactGuide={false}
        compactHud={Boolean(isMobile && mobileGlobeStep)}
        onOpenGuide={() => setGuideOpen(true)}
        center={mobileSpeciesPill}
        tutorialActive={tutorialActive}
        reviewingComplete={reviewingComplete}
        roundIndex={roundIndex}
        roundCount={puzzle.rounds.length}
        revealed={revealed}
        score={playScore}
        puzzleNumber={puzzle.puzzleNumber}
        modeLabel={playModeLabel}
        raiseForMenu={menuOpen}
      />
      {archiveBanner && (
        <p
          data-testid="play-archive-banner"
          className="shrink-0 truncate px-3.5 pb-1 text-center text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)] sm:px-5"
        >
          {archiveBanner}
        </p>
      )}
      <main
        id="main-content"
        tabIndex={-1}
        className={`flex min-h-0 min-w-0 flex-1 ${isMobile ? "flex-col" : ""}`}
      >
      {isMobile && mobileGlobeStep ? <h1 className="sr-only">{promptName}</h1> : null}
      {isMobile && !finished && mobileDossier && (
        <section
          data-testid="mobile-species-dossier"
          data-specimen-state="expanded"
          className="flex min-h-0 flex-1 flex-col bg-[#0b1612]"
        >
          <div
            tabIndex={0}
            role="region"
            aria-label={`${promptName} species card`}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pb-2 pt-3"
          >
            <h1 className="play-species-name play-species-name--dossier shrink-0 font-serif text-[var(--ink-primary)]">{promptName}</h1>
            <FieldSpecimenCard
              species={species}
              showPhoto={specimenVisualsVisible}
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
              revealed={revealed}
              listenAlong={listenFirst}
              songCredit={listenFirst ? displaySongCredit : null}
              songAttributionUrl={listenFirst ? songAttributionUrl : null}
            />
          </div>
          <div className="play-bottom-chrome shrink-0 px-3.5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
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
              className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-white/12 px-3 text-xs text-[var(--ink-primary)]"
            >
              Focus Globe
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <FieldSpecimenCard
              species={species}
              showPhoto={specimenVisualsVisible}
              playingSong={playingSong}
              onInspectPhoto={() => setLightbox(true)}
              variant="dock"
              specimens3d={settings.specimens3d !== false}
              stageActive={!lightbox}
              eyebrow={tutorialActive ? "WARM-UP · 1/1" : undefined}
              title={promptName}
              canPlayCall={canPlayCall}
              onPlayCall={playCall}
              revealed={revealed}
              listenAlong={listenFirst}
              songCredit={listenFirst ? displaySongCredit : null}
              songAttributionUrl={listenFirst ? songAttributionUrl : null}
            />
          </div>
        </aside>
      )}
      <div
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
          flyTarget={flyTarget}
          forceFrame={forceFrameNonce > 0 ? forceFrame : null}
          forceFrameKey={forceFrameNonce > 0 && forceFrame ? `${species.id}:${forcesScope}:${forceFrameNonce}` : null}
          resetView={!revealed && roundIndex > 0}
          idleDrift={!revealed && !finished}
          bottomPadding={settledGlobePad}
          topPadding={isMobile ? 0 : 56}
          attribBottomPx={attribBottom}
          hideAttribution={Boolean(isMobile && sheetExpanded)}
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
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 pb-2 pt-3 ${
            isWideDesktop && !specimenPanelOpen && !revealed && !finished ? "pl-[7.5rem] pr-4" : "px-4"
          } ${settingsOpen || hintsOpen ? "z-50" : "z-10"}`}
        >
          <div className="pointer-events-auto w-full">
            {mode === "challenge" && challenge && (
              <p className="mb-1.5 inline-flex max-w-full truncate rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 py-1 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">
                VERSUS · BEAT {challenge.handle.toUpperCase()}&apos;S {challenge.totalScore}
              </p>
            )}
            <div className={`flex items-start gap-2.5 md:gap-3 ${!revealed && !finished ? "" : "lg:w-full"}`}>
              {specimenVisualsVisible ? (
                <button
                  type="button"
                  data-testid="specimen-open"
                  onClick={() => {
                    if (isMedium) setSpecimenDrawerOpen(true);
                    else setSpecimenSheet(true);
                  }}
                  className={`flex shrink-0 cursor-pointer items-center gap-1.5 ${showInspectChip ? "" : "hidden"}`}
                  aria-label={`Inspect ${species.commonName} field specimen`}
                >
                  <span className="relative h-10 w-10 min-h-10 min-w-10 overflow-hidden rounded-xl border border-white/15 bg-black/30 md:h-16 md:w-16 md:min-h-11 md:min-w-11">
                    <SpecimenPhoto
                      speciesId={species.id}
                      src={species.media.photoThumbUrl}
                      alt={species.commonName}
                      variant="thumb"
                      className="h-full w-full"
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
                  aria-label={`Inspect ${species.commonName} field specimen`}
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
        </div>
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
          className="absolute left-4 top-4 z-20 inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-white/12 bg-[#0a130f]/92 px-3 text-xs text-[var(--ink-primary)]"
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
                showPhoto={specimenVisualsVisible}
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
                revealed={revealed}
                listenAlong={listenFirst}
                songCredit={listenFirst ? displaySongCredit : null}
                songAttributionUrl={listenFirst ? songAttributionUrl : null}
              />
            </div>
          </aside>
        </div>
      )}

      {showFieldDock && (
        <div
          ref={fieldDockRef}
          data-testid="field-dock"
          className={`play-bottom-dock pointer-events-auto min-w-0 text-[length:var(--text-xs)] text-[var(--ink-primary)] ${
            isMobile ? "play-bottom-dock-mobile" : ""
          }`}
        >
          {revealed && currentGuess && reveal && !isMobile && beat2Open && whyHereRound && (
            <div
              ref={whyHereCardRef}
              data-testid="why-here-card"
              className="why-here-card flex min-h-0 min-w-0 max-w-full flex-col overflow-hidden text-left"
            >
              <WhyHereBeat
                speciesName={species.commonName}
                percent={currentGuess.percent}
                distanceKm={currentGuess.distanceKm}
                insideRange={currentGuess.insideRange}
                round={whyHereRound}
                outcome={currentWhyHereOutcome}
                whyHere={species.whyHere}
                onChoose={(driverId) => recordWhyHereOutcome(gradeWhyHereChoice(whyHereRound, driverId))}
                onSkip={() => closeWhyHereBeat("skipped")}
                onContinue={() => {
                  setBeat2Open(false);
                }}
                continueLabel="See pin reveal →"
              />
            </div>
          )}
          {revealed && currentGuess && reveal && !isMobile && !beat2Open && (
            <div className="min-w-0 max-w-full text-left">
              <RevealOutcome
                percent={currentGuess.percent}
                points={currentGuess.points}
                reveal={reveal}
                hook={speciesHabitatHook(species.whyHere)}
                communityCopy={revealed ? communityCopy : null}
              />
              {listenFirst && displaySongCredit && songAttributionUrl ? (
                <a
                  href={songAttributionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-[11px] tracking-[0.04em] text-[#c5d2cb] underline-offset-2 hover:underline"
                >
                  {displaySongCredit}
                </a>
              ) : listenFirst && displaySongCredit ? (
                <p className="mt-2 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{displaySongCredit}</p>
              ) : null}
              {forcesOnReveal && (
                <div className="mt-3">
                  <EarthForceCallout
                    species={species}
                    scope={forcesScope}
                    onScopeChange={(scope) => {
                      setForcesScope(scope);
                      setForcesFocus(scope === "all" ? "all" : forceCategoryForDriver(speciesDriver.driverId) ?? "all");
                      writeEarthForcesPreference(true);
                      if (scope === "species") setForceFrameNonce((value) => value + 1);
                    }}
                    onClearForces={() => {
                      writeEarthForcesPreference(false);
                      setForcesScope("species");
                      setForcesFocus("all");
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
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-sm"
                >
                  Field Note {noteOpen ? "↑" : "↓"}
                </button>
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-sm"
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
            latLines={latLines}
            onLatLinesChange={writeLatLinesPreference}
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

      {isMobile && mobileGlobeStep && !(hideSpecimenVisuals && !revealed) && (
        <p
          className={`hud-panel play-prompt-pill pointer-events-none absolute left-1/2 z-20 w-max max-w-[92vw] -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs tracking-[0.04em] text-[var(--ink-primary)] transition-opacity duration-500 ${
            hintVisible && !runStarted && !revealed ? "opacity-100" : "opacity-0"
          }`}
        >
          {tapToConfirm ? "Drop a pin, then lock in your guess" : "Tap where you think it lives"}
        </p>
      )}

      {hideSpecimenVisuals && !revealed && !(tapToConfirm && pending) && (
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
              rel="noopener noreferrer"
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

      {songCreditOnGlobe && !hideSpecimenVisuals && !revealed && !(tapToConfirm && pending) && (
        <div className="hud-panel play-dock-offset absolute left-1/2 z-20 w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl p-3 md:p-4">
          {displaySongCredit && songAttributionUrl ? (
            <a
              href={songAttributionUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={displaySongCredit}
              aria-label={displaySongCredit}
              className="block text-[11px] tracking-[0.04em] text-[#c5d2cb] underline-offset-2 hover:underline"
            >
              {displaySongCredit}
            </a>
          ) : displaySongCredit ? (
            <p className="text-[11px] tracking-[0.04em] text-[#c5d2cb]">{displaySongCredit}</p>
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


      {isMobile && revealed && !finished && currentGuess && reveal && beat2Open && whyHereRound && (
        <div
          ref={whyHereCardRef}
          data-testid="why-here-card"
          tabIndex={0}
          role="region"
          aria-label="Why Here choices"
          className="why-here-card fixed left-3 right-3 z-40 flex max-h-[min(72dvh,calc(100dvh-11.5rem))] flex-col overflow-hidden rounded-[1.25rem] border border-white/12 bg-[rgba(10,19,15,0.92)] p-3 shadow-[0_-18px_50px_rgba(0,0,0,0.45)] backdrop-blur-md"
          style={{ bottom: `calc(${MOBILE_DOCK_CLEARANCE}px + env(safe-area-inset-bottom))` }}
        >
          <WhyHereBeat
            compact
            speciesName={species.commonName}
            percent={currentGuess.percent}
            distanceKm={currentGuess.distanceKm}
            insideRange={currentGuess.insideRange}
            round={whyHereRound}
            outcome={currentWhyHereOutcome}
            whyHere={species.whyHere}
            onChoose={(driverId) => recordWhyHereOutcome(gradeWhyHereChoice(whyHereRound, driverId))}
            onSkip={() => closeWhyHereBeat("skipped")}
            onContinue={() => setBeat2Open(false)}
            continueLabel="See pin reveal →"
          />
        </div>
      )}

      {isMobile && revealed && !finished && currentGuess && reveal && !beat2Open && (
        <div
          id="field-note-panel"
          ref={sheetNodeRef}
          data-testid="field-note-sheet"
          data-sheet-detent={liveSheetDetent}
          className={`field-note-sheet fixed z-40 flex flex-col border border-white/12 bg-[var(--surface-card)] shadow-[0_-18px_50px_rgba(0,0,0,0.45)] pointer-events-auto ${
            sheetDragging ? "is-dragging" : "is-open"
          }`}
          style={
            {
              ["--sheet-height"]: `${sheetHeight}px`,
              ["--sheet-bottom"]: `${sheetPadBottom}px`,
            } as React.CSSProperties
          }
          role={sheetExpanded ? "dialog" : undefined}
          aria-modal={sheetExpanded ? true : undefined}
          aria-labelledby={sheetExpanded ? "mobile-field-note-title" : undefined}
          aria-hidden={!revealed}
        >
          <div
            data-sheet-handle=""
            className="flex shrink-0 cursor-grab flex-col items-center justify-center touch-none"
            style={{ touchAction: "none" }}
            onPointerDown={(event) => onSheetPointerDown(sheetPeek ? "peek" : "handle", event)}
            onPointerMove={onSheetPointerMove}
            onPointerUp={onSheetPointerUp}
            onPointerCancel={onSheetPointerCancel}
          >
            <span className="mt-1 h-1 w-9 rounded-full bg-white/30" aria-hidden />
            <button
              type="button"
              data-testid="field-note-toggle"
              aria-expanded={sheetExpanded}
              aria-controls="field-note-panel"
              aria-label={sheetExpanded ? "Field note ↓" : "Field note ↑"}
              className="inline-flex h-11 min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-[13px] text-[var(--accent-brass)]"
              onClick={() => applySheet({ type: "TAP_HANDLE" })}
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  applySheet({ type: "TAP_EXPAND" });
                } else if (event.key === "ArrowDown") {
                  event.preventDefault();
                  applySheet({ type: "TAP_PEEK" });
                }
              }}
            >
              {sheetExpanded ? "Field note ↓" : "Field note ↑"}
            </button>
          </div>

          {sheetPeek ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div
                data-testid="field-note-peek-scroll"
                data-overflow={peekOverflow ? "true" : "false"}
                className="field-note-peek-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3"
              >
                <RevealOutcome
                  compact
                  percent={currentGuess.percent}
                  points={currentGuess.points}
                  reveal={reveal}
                  hook={speciesHabitatHook(species.whyHere)}
                  communityCopy={revealed ? communityCopy : null}
                />
              </div>
              <div
                data-testid="field-note-peek-footer"
                className="relative z-[1] mt-3 shrink-0 bg-[var(--surface-card)] pt-1 pb-1"
              >
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex h-11 min-h-11 w-full cursor-pointer items-center justify-center rounded-xl px-3 text-sm"
                >
                  {tutorialActive
                    ? "Start Daily 5 →"
                    : roundIndex >= puzzle.rounds.length - 1
                      ? "See Score →"
                      : "Next Round →"}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 items-center justify-between gap-3 pb-2">
                <p id="mobile-field-note-title" className="font-serif text-xl text-white">
                  Field Note
                </p>
                <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[11px] font-semibold ${reveal.accentClass}`}>
                  {reveal.badge} · {currentGuess.percent}%
                </span>
              </div>
              <div
                data-testid="field-note-sheet-scroll"
                tabIndex={0}
                role="region"
                aria-label="Field note"
                className="field-note-sheet-scroll min-h-0 flex-1 overflow-y-auto pb-6 text-left text-sm text-[var(--ink-secondary)]"
                onPointerDown={(event) => event.stopPropagation()}
                onWheel={(event) => event.stopPropagation()}
                onTouchMove={(event) => event.stopPropagation()}
              >
                {forcesOnReveal && (
                  <div className="pb-3">
                    <EarthForceCallout
                      species={species}
                      scope={forcesScope}
                      onScopeChange={(scope) => {
                        setForcesScope(scope);
                        setForcesFocus(scope === "all" ? "all" : forceCategoryForDriver(speciesDriver.driverId) ?? "all");
                        writeEarthForcesPreference(true);
                        if (scope === "species") setForceFrameNonce((value) => value + 1);
                      }}
                      onClearForces={() => {
                        writeEarthForcesPreference(false);
                        setForcesScope("species");
                        setForcesFocus("all");
                      }}
                    />
                  </div>
                )}
                <FieldNoteBody
                  species={species}
                  onLearnMore={() => setGuideOpen(true)}
                  omitDriver={forcesOnReveal}
                />
              </div>
              <div className="relative z-[1] mt-3 flex shrink-0 gap-2 border-t border-white/15 bg-[var(--surface-card)] pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
                <button
                  type="button"
                  onClick={nextRound}
                  className="btn-primary inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full px-4 py-2 text-sm"
                >
                  {tutorialActive
                    ? "Start Daily 5 →"
                    : roundIndex >= puzzle.rounds.length - 1
                      ? "See Score →"
                      : "Next Round →"}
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
          tabIndex={0}
          className="max-h-[90dvh] w-full overflow-auto rounded-2xl border border-[#e8e3d5]/12 bg-[var(--surface-card)] p-4"
        >
          <h2 id="field-specimen-sheet-title" className="sr-only">
            {species.commonName} field specimen
          </h2>
          <FieldSpecimenCard
            species={species}
            showPhoto={specimenVisualsVisible}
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
            revealed={revealed}
            listenAlong={listenFirst}
            songCredit={listenFirst ? displaySongCredit : null}
            songAttributionUrl={listenFirst ? songAttributionUrl : null}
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
        overlayClassName="bg-[rgba(7,13,11,0.96)]"
        className="relative z-10 flex max-h-[min(100dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] w-full max-w-5xl flex-col items-stretch"
      >
          <figure className="flex max-h-[min(100dvh-1.5rem,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.5rem))] w-full max-w-5xl flex-col items-center overflow-hidden rounded-2xl border border-[var(--border-control)] bg-[#070d0b] px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
            <div className="mb-2 flex w-full items-center justify-between gap-3">
              <h2 id="photo-lightbox-title" className="min-w-0 truncate font-serif text-lg text-[var(--ink-primary)]">
                {species.commonName}
              </h2>
              <button
                type="button"
                data-testid="play-lightbox-close"
                aria-label="Close"
                onClick={() => setLightbox(false)}
                className="play-lightbox-close btn-icon h-11 w-11 shrink-0 cursor-pointer rounded-full text-xl leading-none"
              >
                ×
              </button>
            </div>
            {species.media.model3dUrl || species.media.cutoutUrl ? (
              <SpecimenInspectStage
                species={species}
                className="w-full max-w-3xl"
                stageClassName="h-[min(68dvh,32rem)] overflow-hidden rounded-2xl"
                allow3d={settings.specimens3d !== false && specimenVisualsVisible}
                onInspect3d={() => setLightbox(false)}
              />
            ) : (
            <>
            <SpecimenImage
              src={species.media.photoUrl}
              alt={species.commonName}
              className="max-h-[68dvh] w-full rounded-2xl object-contain"
            />
            <figcaption className="mt-3 max-w-2xl text-center text-xs tracking-[0.04em] text-[var(--ink-secondary)]">
              {species.commonName} · {species.media.photoCredit}
              {species.media.photoLicense ? ` · ${species.media.photoLicense}` : ""}
            </figcaption>
            </>
            )}
          </figure>
      </AccessibleDialog>

      </div>
      </main>

      {reviewingComplete && (
        <div
          data-testid="completed-run-bar"
          className="safe-hud-bottom pointer-events-auto absolute inset-x-2 z-30 flex flex-nowrap items-center justify-center gap-1.5 rounded-2xl border border-[#e5d5ad]/14 bg-[rgba(13,25,20,0.96)] px-2 py-2 text-sm text-[var(--ink-primary)] shadow-[0_12px_40px_rgba(0,0,0,0.45)] min-[390px]:inset-x-3 min-[390px]:gap-2 min-[390px]:px-3 min-[390px]:py-2.5 md:inset-x-auto md:left-1/2 md:w-[min(92vw,28rem)] md:-translate-x-1/2"
        >
          <p className="min-w-0 shrink text-[var(--ink-secondary)]">
            <span className="sm:hidden whitespace-nowrap">
              {mode === "pack" ? "Saved" : mode === "challenge" ? "Saved" : "Saved"}
              {finished ? ` · ${finished.totalScore}` : ""}
            </span>
            <span className="hidden sm:inline whitespace-nowrap">
              {mode === "pack" ? "Pack saved" : mode === "challenge" ? "Challenge saved" : "Daily 5 saved"}
              {finished ? ` · ${finished.totalScore}` : ""}
            </span>
          </p>
          <button
            type="button"
            data-testid="view-score-card"
            className="btn-primary inline-flex min-h-11 shrink-0 items-center rounded-full px-3 py-2 text-sm min-[390px]:px-4"
            onClick={() => setScorecardOpen(true)}
          >
            <span className="min-[360px]:hidden">Score</span>
            <span className="hidden min-[360px]:inline">View Score Card</span>
          </button>
          <Link
            href="/"
            className="btn-ghost inline-flex min-h-11 shrink-0 items-center rounded-full px-3 py-2 text-sm min-[390px]:px-4"
          >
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
            setBeat2Open(false);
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
                showToast({ message: "Challenge link copied", tone: "copy" });
                window.setTimeout(() => setToast(null), 1800);
              }
              if (outcome === "shared") {
                setToast("Challenge shared");
                showToast({ message: "Challenge shared", tone: "success" });
                window.setTimeout(() => setToast(null), 1800);
              }
            });
          }}
        />
      )}

      {scorecardVisible && mode !== "pack" && mode !== "challenge" && finished && (
        <ScoreCard
          result={finished}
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
            setBeat2Open(false);
            setNoteOpen(true);
          }}
          onToast={setToast}
          practiceReplay={practiceReplay}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="safe-hud-bottom absolute left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#4ad691] px-4 py-2 text-sm font-semibold text-[#082016]"
        >
          {toast}
        </div>
      )}

      <PlayNavMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenGuide={() => {
          setMenuOpen(false);
          setGuideOpen(true);
        }}
      />
      <FieldGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <AccessibleDialog
        open={tutorialPhase === "offer"}
        onClose={() => {
          markTutorialDone();
          setTutorialPhase("idle");
        }}
        labelledBy="tutorial-offer-title"
        describedBy="tutorial-offer-desc"
        className="topo-card relative z-10 w-full max-w-md rounded-[var(--radius-card)] p-5"
      >
        <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-brass)]">WARM-UP · 1/1</p>
        <h2 id="tutorial-offer-title" className="play-species-name font-serif mt-1 text-white">
          Galápagos Marine Iguana
        </h2>
        <p id="tutorial-offer-desc" className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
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
      </AccessibleDialog>
    </div>
  );
}
