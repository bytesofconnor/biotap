"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { EarthForceCallout } from "@/components/EarthForceCallout";
import { FieldSpecimenCard } from "@/components/FieldSpecimenCard";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { FieldRuleCard } from "@/components/paths/FieldRuleCard";
import { PathExitSheet } from "@/components/paths/PathExitSheet";
import { UnitCompletePlate } from "@/components/paths/UnitCompletePlate";
import { WhyHerePanel } from "@/components/paths/WhyHerePanel";
import {
  getPath,
  getUnit,
  PATHS_BY_TIER,
  TIER_META,
  type FieldRule,
  type PathSlug,
  type PathTier,
} from "@/content/learningPaths";
import { REALM_LOOKUP, SPECIES_BY_ID, getSpecies } from "@/data";
import { habitatElevationHint, MAX_DEDUCTION_HINTS } from "@/domain/hints";
import { nearestRangePoint } from "@/domain/geo";
import { naturalistOneLiner } from "@/domain/reveal-copy";
import { getRevealFeedback } from "@/domain/reveal-feedback";
import {
  formatKm,
  formatRangeDistance,
  scoreGuess,
  toRoundGuess,
} from "@/domain/scoring";
import { resolveTapToConfirm } from "@/domain/tap-mode";
import type { LngLat, RoundGuess } from "@/domain/types";
import { driverForSpecies, forceCategoryForDriver } from "@/lib/earthForces/drivers";
import type { ForcesFocus } from "@/lib/earthForces/earthForcesLayers";
import { primaryForceForSpecies } from "@/lib/earthForces/speciesForce";
import { canAccess } from "@/lib/entitlements";
import {
  EXAM_DEFINITIONS,
  evaluateExam,
  selectExamRounds,
  type ExamDefinition,
  type ExamRoundResult,
} from "@/lib/paths/examRules";
import {
  loadPathProgress,
  recordExamAttempt,
  recordUnitAttempt,
  savePathProgress,
  unitKey,
} from "@/lib/paths/pathProgress";
import {
  normalizeUnitPercent,
  plateForPercent,
  selectUnitRounds,
} from "@/lib/paths/selectUnitRounds";
import { usePlayerStore } from "@/lib/player-store";

type PathSessionProps =
  | { mode: "unit"; pathSlug: string; unitSlug: string }
  | { mode: "exam"; tier: PathTier };

type Phase = "lesson" | "play" | "complete";

function useIsMobile(breakpoint = 768) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const apply = () => setMobile(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [breakpoint]);
  return mobile;
}

export function PathSession(props: PathSessionProps) {
  const { settings } = usePlayerStore();
  const isMobile = useIsMobile();
  const tapToConfirm = resolveTapToConfirm(settings.tapToConfirm);

  const path = props.mode === "unit" ? getPath(props.pathSlug) : undefined;
  const unitDef = props.mode === "unit" && path ? getUnit(path, props.unitSlug) : undefined;
  const tier: PathTier = props.mode === "exam" ? props.tier : path?.tier ?? "easy";
  const examDef: ExamDefinition | null =
    props.mode === "exam" ? EXAM_DEFINITIONS[props.tier] : null;
  const barePlanet = Boolean(examDef?.barePlanet);
  const [attemptNonce, setAttemptNonce] = useState(0);

  const attempt = useMemo(() => {
    if (typeof window === "undefined") return 0;
    const store = loadPathProgress();
    if (props.mode === "exam") return (store.exams[props.tier]?.attempts ?? 0) + attemptNonce;
    if (!path) return 0;
    return (store.units[unitKey(path.slug, props.unitSlug)]?.attempts ?? 0) + attemptNonce;
  }, [props, path, attemptNonce]);

  const session = useMemo(() => {
    if (props.mode === "exam") {
      const micro = new Set(
        Object.values(SPECIES_BY_ID)
          .filter((species) => species.microEndemic)
          .map((species) => species.id),
      );
      return selectExamRounds({ tier: props.tier, attempt, microEndemicIds: micro });
    }
    if (!path || !unitDef) return { speciesIds: [] as string[], multipliers: [] as number[], seed: 0 };
    return selectUnitRounds({
      pathSlug: path.slug,
      unitSlug: unitDef.slug,
      speciesIds: unitDef.speciesIds,
      attempt,
    });
  }, [props, path, unitDef, attempt]);

  const fieldRules: FieldRule[] =
    props.mode === "unit" && unitDef && "fieldRules" in unitDef ? unitDef.fieldRules : [];

  const levers = path?.levers;
  const isCheck = props.mode === "unit" && props.unitSlug === "check";
  const hintsMode: "free" | "cost" | "hidden" = examDef
    ? examDef.hints === "hidden"
      ? "hidden"
      : "cost"
    : isCheck
      ? levers?.checkHints ?? "hidden"
      : levers?.lessonHints ?? "free";
  const hintsAllowed = hintsMode !== "hidden" && canAccess("paths");
  const guided =
    !examDef &&
    Boolean(levers?.guidedRounds) &&
    (levers?.prompts === "guided" || levers?.prompts === "prompts");

  const [phase, setPhase] = useState<Phase>(() =>
    props.mode === "exam" || fieldRules.length === 0 ? "play" : "lesson",
  );
  const [roundIndex, setRoundIndex] = useState(0);
  const [pending, setPending] = useState<LngLat | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [guesses, setGuesses] = useState<RoundGuess[]>([]);
  const [examRounds, setExamRounds] = useState<ExamRoundResult[]>([]);
  const [deductionHints, setDeductionHints] = useState(0);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [forcesFocus, setForcesFocus] = useState<ForcesFocus>("all");
  const [lightbox, setLightbox] = useState(false);
  const [savedComplete, setSavedComplete] = useState(false);
  const [mobilePhase, setMobilePhase] = useState<"dossier" | "globe">("dossier");

  const speciesId = session.speciesIds[roundIndex];
  const species = speciesId ? getSpecies(speciesId) : null;
  const multiplier = session.multipliers[roundIndex] ?? 1;
  const currentGuess = guesses[roundIndex] ?? null;
  const totalRounds = session.speciesIds.length;

  const guidedRound = guided && roundIndex < 2 && !revealed && !barePlanet;
  const showLat = guidedRound;
  const showForcesReveal = Boolean(revealed && species && !barePlanet);
  const speciesForce = species ? primaryForceForSpecies(species) : null;
  const speciesDriver = species ? driverForSpecies(species) : null;

  const avgSoFar = useMemo(() => {
    if (guesses.length === 0) return 0;
    return normalizeUnitPercent(guesses.map((g) => g.percent));
  }, [guesses]);

  const breadcrumb =
    props.mode === "exam"
      ? `${TIER_META[tier].title} · Exam`
      : `${path?.shortTitle ?? "Path"} · ${unitDef?.title ?? ""}`;

  const backHref =
    props.mode === "exam" ? `/paths?tier=${props.tier}` : path ? `/paths/${path.slug}` : "/paths";

  const resetRoundUi = useCallback(() => {
    setPending(null);
    setRevealed(false);
    setDeductionHints(0);
    setHintsOpen(false);
    setMobilePhase("dossier");
  }, []);

  const commitGuess = useCallback(
    (tap: LngLat) => {
      if (!species || revealed) return;
      const usedHints = hintsMode === "free" ? 0 : deductionHints;
      const breakdown = scoreGuess({
        tap,
        species,
        multiplier,
        usedPhotoHint: false,
        usedDeductionHints: usedHints,
        realms: REALM_LOOKUP,
      });
      const guess = toRoundGuess(species.id, tap, false, breakdown, usedHints);
      setGuesses((prev) => {
        const next = [...prev];
        next[roundIndex] = guess;
        return next;
      });
      if (props.mode === "exam") {
        setExamRounds((prev) => {
          const next = [...prev];
          next[roundIndex] = {
            percent: guess.percent,
            distanceKm: guess.distanceKm,
            insideRange: guess.insideRange,
            microEndemic: species.microEndemic,
          };
          return next;
        });
      }
      setRevealed(true);
      setPending(tap);
      setHintsOpen(false);
    },
    [species, revealed, hintsMode, deductionHints, multiplier, roundIndex, props.mode],
  );

  const onTap = useCallback(
    (point: LngLat) => {
      if (revealed || phase !== "play") return;
      if (tapToConfirm) {
        setPending(point);
        return;
      }
      commitGuess(point);
    },
    [revealed, phase, tapToConfirm, commitGuess],
  );

  const finishSession = useCallback(
    (finalGuesses: RoundGuess[], finalExam: ExamRoundResult[]) => {
      if (savedComplete) {
        setPhase("complete");
        return;
      }
      const percents = finalGuesses.map((g) => g.percent);
      const percent = normalizeUnitPercent(percents);
      const plate = plateForPercent(percent);
      const missed = finalGuesses.filter((g) => g.percent < 50).map((g) => g.speciesId);

      if (props.mode === "unit" && path) {
        const store = recordUnitAttempt(
          loadPathProgress(),
          path.slug as PathSlug,
          props.unitSlug,
          percent,
          plate,
          missed,
        );
        savePathProgress(store);
      } else if (props.mode === "exam") {
        const verdict = evaluateExam(props.tier, finalExam);
        const store = recordExamAttempt(loadPathProgress(), props.tier, verdict.averagePercent, verdict.passed);
        savePathProgress(store);
      }
      setSavedComplete(true);
      setPhase("complete");
    },
    [props, path, savedComplete],
  );

  const nextRound = useCallback(() => {
    if (roundIndex >= totalRounds - 1) {
      finishSession(guesses, examRounds);
      return;
    }
    setRoundIndex((value) => value + 1);
    resetRoundUi();
  }, [roundIndex, totalRounds, finishSession, guesses, examRounds, resetRoundUi]);

  const completionPercent = normalizeUnitPercent(guesses.map((g) => g.percent));
  const completionPlate = plateForPercent(completionPercent);

  const examVerdict = useMemo(() => {
    if (props.mode !== "exam") return null;
    const weakest = PATHS_BY_TIER[props.tier][0]?.title;
    return evaluateExam(props.tier, examRounds, weakest);
  }, [props, examRounds]);

  const nextHref = useMemo(() => {
    if (props.mode !== "unit" || !path) return null;
    if (props.unitSlug === "check") return `/paths/exam/${path.tier}`;
    const order = ["unit-1", "unit-2", "unit-3", "unit-4", "check"];
    const idx = order.indexOf(props.unitSlug);
    const next = order[idx + 1];
    return next ? `/paths/${path.slug}/${next}` : `/paths/${path.slug}`;
  }, [props, path]);

  if ((props.mode === "unit" && (!path || !unitDef)) || totalRounds === 0 || !canAccess("paths")) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[var(--bg-space)] px-4 text-[var(--ink-secondary)]">
        <div className="text-center">
          <p>This lesson could not be loaded.</p>
          <Link href="/paths" className="mt-4 inline-flex min-h-11 items-center text-[var(--accent-brass)]">
            Back to Paths
          </Link>
        </div>
      </div>
    );
  }

  if (phase === "lesson") {
    return (
      <div
        data-testid="path-session"
        className="flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden bg-[var(--bg-space)] px-4 py-8"
      >
        <FieldRuleCard
          rules={fieldRules}
          title={unitDef?.title ?? "Field rule"}
          onContinue={() => setPhase("play")}
          onSkip={() => setPhase("play")}
        />
      </div>
    );
  }

  if (phase === "complete") {
    return (
      <div
        data-testid="path-session"
        className="flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden bg-[var(--bg-space)] px-4 py-8"
      >
        <UnitCompletePlate
          title={
            props.mode === "exam"
              ? examDef?.badge ?? "Field Exam"
              : unitDef?.title ?? "Unit complete"
          }
          percent={props.mode === "exam" ? examVerdict?.averagePercent ?? completionPercent : completionPercent}
          plate={completionPlate}
          backHref={backHref}
          nextHref={
            props.mode === "exam" ? (examVerdict?.passed ? backHref : null) : nextHref
          }
          nextLabel={
            props.mode === "exam"
              ? examVerdict?.passed
                ? "Back to trail →"
                : "Try again →"
              : props.unitSlug === "check"
                ? "Field Exam →"
                : "Next unit →"
          }
          examMessage={examVerdict?.message}
          passed={examVerdict?.passed}
          onRetry={
            props.mode === "exam" && !examVerdict?.passed
              ? () => {
                  setAttemptNonce((value) => value + 1);
                  setGuesses([]);
                  setExamRounds([]);
                  setRoundIndex(0);
                  setSavedComplete(false);
                  setPhase("play");
                  setPending(null);
                  setRevealed(false);
                  setDeductionHints(0);
                  setHintsOpen(false);
                  setMobilePhase("dossier");
                }
              : undefined
          }
        />
      </div>
    );
  }

  if (!species) {
    return null;
  }

  const reveal = currentGuess ? getRevealFeedback(currentGuess.percent, currentGuess.distanceKm) : null;
  const arcTarget = revealed && pending ? nearestRangePoint(pending, species.range) : null;
  const kmLabel =
    revealed && currentGuess && currentGuess.distanceKm > 0 ? formatKm(currentGuess.distanceKm) : null;
  const promptLine =
    guidedRound && levers?.prompts !== "none"
      ? levers?.prompts === "guided"
        ? "Latitude guides are on for these early rounds."
        : "Use the regional force cues, then place your pin."
      : "Tap the globe to place your guess";

  const mobileDossier = isMobile && mobilePhase === "dossier";
  const mobileGlobeStep = isMobile && mobilePhase === "globe";

  return (
    <div
      data-testid="path-session"
      className="flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-[var(--bg-space)]"
    >
      <header
        className="relative z-20 flex shrink-0 items-center gap-2 px-3 pb-1 pt-[max(8px,env(safe-area-inset-top))] text-[length:var(--text-xs)] tracking-[0.04em] text-[var(--ink-secondary)]"
      >
        <button
          type="button"
          data-testid="path-exit-button"
          onClick={() => setExitOpen(true)}
          className="btn-ghost inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]"
          aria-label="Leave path"
        >
          ‹ Paths
        </button>
        {mobileGlobeStep ? (
          <button
            type="button"
            data-testid="path-species-pill"
            aria-label={`Review ${species.commonName} species card`}
            onClick={() => setMobilePhase("dossier")}
            className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/[0.12] bg-white/[0.06] px-1.5 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]"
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
            <span className="min-w-0 flex-1 truncate font-serif text-[13px] leading-tight text-[var(--ink-primary)]">
              {species.commonName}
            </span>
            <span className="hidden shrink-0 items-center gap-0.5 text-[length:var(--text-2xs)] text-[var(--accent-brass)] min-[400px]:inline-flex">
              Card
              <span aria-hidden>‹</span>
            </span>
          </button>
        ) : (
          <p className="min-w-0 flex-1 truncate text-[var(--ink-muted)]">{breadcrumb}</p>
        )}
        <span className="tnum shrink-0">
          {roundIndex + 1}/{totalRounds}
        </span>
        <span className="tnum shrink-0 text-[var(--ink-muted)]">{avgSoFar}%</span>
      </header>

      {mobileDossier ? (
        <section
          data-testid="path-mobile-dossier"
          className="flex min-h-0 flex-1 flex-col bg-[var(--bg-space)]"
        >
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pb-2 pt-3">
            <h1 className="mb-2 shrink-0 font-serif text-[1.65rem] leading-tight text-[var(--ink-primary)]">
              {species.commonName}
            </h1>
            <FieldSpecimenCard
              species={species}
              showPhoto
              playingSong={false}
              onInspectPhoto={() => setLightbox(true)}
              variant="dock"
              specimens3d={settings.specimens3d !== false}
              stageActive={!lightbox}
              hideTitle
              hideInspectBadge
              layout="dossier"
              revealed={revealed}
            />
          </div>
          <div className="shrink-0 px-3.5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
            <button
              type="button"
              data-testid="path-place-pin-cta"
              onClick={() => setMobilePhase("globe")}
              className="inline-flex h-[50px] min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl bg-[#e6a84c] px-4 text-base font-semibold text-[#1a1408] shadow-[0_10px_28px_rgba(230,168,76,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)]"
            >
              {revealed ? "Back to Globe →" : "Place Pin on Globe →"}
            </button>
          </div>
        </section>
      ) : null}

      <div
        className={`flex min-h-0 min-w-0 flex-1 ${isMobile ? "flex-col" : ""} ${mobileDossier ? "hidden" : ""}`}
        hidden={mobileDossier}
      >
      {!isMobile ? (
        <aside className="flex h-full w-[320px] shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--surface-card)] p-4">
          <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">FIELD SPECIMEN</p>
          <h1 className="font-serif mt-1 text-2xl text-[var(--ink-primary)]">{species.commonName}</h1>
          <div className="mt-3 min-h-0 flex-1 overflow-auto">
            <FieldSpecimenCard
              species={species}
              showPhoto
              playingSong={false}
              onInspectPhoto={() => setLightbox(true)}
              variant="dock"
              specimens3d={settings.specimens3d !== false}
              stageActive={!lightbox}
              revealed={revealed}
            />
          </div>
        </aside>
      ) : null}

      <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <div data-testid="path-globe-frame" className="relative min-h-0 w-full flex-1">
          <div className="absolute inset-0">
            <GlobeErrorBoundary>
              <GlobeCanvas
                className="h-full w-full"
                framing="play"
                latLines={showLat}
                earthForces={showForcesReveal}
                earthForcesFocus={forcesFocus}
                earthForcesFeatureId={showForcesReveal ? speciesForce?.id ?? null : null}
                earthForcesFeatureType={showForcesReveal ? speciesForce?.forceType ?? null : null}
                pin={pending}
                pinPending={Boolean(pending && tapToConfirm && !revealed)}
                range={revealed ? species.range : null}
                arcTo={revealed ? arcTarget : null}
                kmLabel={kmLabel}
                flyTarget={revealed && pending ? { pin: pending, range: species.range } : null}
                resetView={!revealed && roundIndex > 0}
                idleDrift={!revealed}
                dragGuardMs={settings.dragGuardMs}
                pinchGuardMs={settings.pinchGuardMs}
                holdToPlace={settings.holdToPlace}
                inertiaSensitivity={settings.inertiaSensitivity}
                onTap={onTap}
              />
            </GlobeErrorBoundary>
          </div>

          {revealed && currentGuess && reveal ? (
            <div
              data-testid="path-reveal-sheet"
              className="pointer-events-auto absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex max-h-[min(62dvh,calc(100dvh-10.5rem))] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)] shadow-[0_18px_50px_rgba(0,0,0,0.45)] md:inset-x-auto md:bottom-6 md:left-6 md:w-[min(92vw,380px)] md:max-h-[min(70dvh,520px)]"
            >
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-2 pt-4">
                <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--accent-brass)]">
                  {reveal.badge.toUpperCase()} · ×{multiplier}
                </p>
                <p className="font-serif mt-1 text-base leading-snug text-[var(--ink-primary)] sm:text-lg md:text-xl md:leading-tight">
                  {naturalistOneLiner(currentGuess.percent)}
                </p>
                <WhyHerePanel
                  whyHere={species.whyHere}
                  distanceLabel={formatRangeDistance(currentGuess.distanceKm)}
                  percent={currentGuess.percent}
                />
                {showForcesReveal ? (
                  <div className="mt-3">
                    <EarthForceCallout
                      species={species}
                      scope="species"
                      onScopeChange={(scope) => {
                        setForcesFocus(
                          scope === "all"
                            ? "all"
                            : forceCategoryForDriver(speciesDriver?.driverId ?? "rain-shadow") ?? "all",
                        );
                      }}
                    />
                  </div>
                ) : null}
              </div>
              <div className="shrink-0 border-t border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 py-3">
                <button
                  type="button"
                  data-testid="path-next-round"
                  onClick={nextRound}
                  className="btn-primary inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold"
                >
                  {roundIndex >= totalRounds - 1 ? "See result →" : "Next round →"}
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {!revealed ? (
          <div
            data-testid="path-hint-bar"
            className="relative z-20 shrink-0 border-t border-[var(--border-default)] bg-[var(--surface-card)] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
          >
            <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-2">
              {hintsAllowed ? (
                <button
                  type="button"
                  data-testid="path-hint-button"
                  aria-expanded={hintsOpen}
                  aria-controls="path-hint-sheet"
                  onClick={(event) => {
                    event.stopPropagation();
                    setHintsOpen((value) => !value);
                  }}
                  className="btn-toggle inline-flex h-11 min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] px-4 text-sm"
                >
                  Hint
                </button>
              ) : null}
              {!pending ? (
                <p className="text-center text-sm text-[var(--ink-secondary)]">{promptLine}</p>
              ) : tapToConfirm ? (
                <>
                  <button
                    type="button"
                    data-testid="path-confirm-pin"
                    onClick={() => commitGuess(pending)}
                    className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 text-sm font-semibold"
                  >
                    Confirm pin
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending(null)}
                    className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                  >
                    Move pin
                  </button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </main>
      </div>

      {hintsOpen && hintsAllowed && !revealed ? (
        <AccessibleDialog
          open={hintsOpen}
          onClose={() => setHintsOpen(false)}
          labelledBy="path-hint-title"
          closeOnBackdrop
          className="relative z-10 w-full max-w-lg max-h-[85dvh] overflow-auto rounded-t-[24px] border border-[var(--border-default)] bg-[var(--surface-elevated)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[var(--radius-card)]"
        >
          <div id="path-hint-sheet" data-testid="path-hint-sheet">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">
                  DEDUCTION HINTS
                </p>
                <h2 id="path-hint-title" className="font-serif mt-1 text-xl text-[var(--ink-primary)]">
                  Field cues
                </h2>
              </div>
              <ModalCloseButton onClick={() => setHintsOpen(false)} />
            </div>
            {deductionHints >= 1 ? (
              <p className="text-sm text-[var(--ink-primary)]">{habitatElevationHint(species)}</p>
            ) : null}
            {deductionHints >= 2 && speciesDriver ? (
              <p className="mt-2 text-sm text-[var(--accent-brass)]">Earth Force · {speciesDriver.label}</p>
            ) : null}
            {deductionHints < MAX_DEDUCTION_HINTS ? (
              <button
                type="button"
                data-testid="path-reveal-hint"
                className="btn-ghost mt-4 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => setDeductionHints((value) => Math.min(MAX_DEDUCTION_HINTS, value + 1))}
              >
                {deductionHints === 0
                  ? hintsMode === "free"
                    ? "Reveal habitat cue"
                    : "Habitat hint (−10 pts)"
                  : hintsMode === "free"
                    ? "Reveal Earth Force cue"
                    : "Earth Force hint (−15 pts)"}
              </button>
            ) : null}
            <p className="mt-3 text-[length:var(--text-xs)] text-[var(--ink-muted)]">
              {hintsMode === "free"
                ? "Lesson hints are free on this trail."
                : "Hints cost points on this check."}
            </p>
          </div>
        </AccessibleDialog>
      ) : null}

      <PathExitSheet open={exitOpen} onClose={() => setExitOpen(false)} backHref={backHref} />

      {lightbox ? (
        <AccessibleDialog
          open={lightbox}
          onClose={() => setLightbox(false)}
          labelledBy="path-lightbox-title"
          className="topo-card relative z-10 w-full max-w-lg rounded-[var(--radius-card)] p-4"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 id="path-lightbox-title" className="font-serif text-xl">
              {species.commonName}
            </h2>
            <ModalCloseButton onClick={() => setLightbox(false)} />
          </div>
          <FieldSpecimenCard
            species={species}
            showPhoto
            playingSong={false}
            onInspectPhoto={() => undefined}
            variant="sheet"
            specimens3d={settings.specimens3d !== false}
            revealed={revealed}
          />
        </AccessibleDialog>
      ) : null}
    </div>
  );
}
