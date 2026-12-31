"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { FieldPhotoPicker } from "@/components/cards/FieldPhotoPicker";
import { PassportSeal } from "@/components/cards/PassportSeal";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import { SpecimenViewToggle } from "@/components/specimen/SpecimenViewToggle";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";
import { prefersReducedMotion } from "@/lib/atlas/fieldGuideCopy";
import {
  compressFieldPhoto,
  stampYear,
  type LifeListEntry,
  type LifeListSightingType,
} from "@/lib/lifeList";
import {
  IUCN_PIP_CODES,
  formatSightedDate,
  specimenCardModel,
  type GameMasteryRecord,
} from "@/lib/specimenCards";
import {
  defaultSpecimenView,
  specimenCutoutUrl,
  specimenTogglePrimary,
  type SpecimenStageView,
} from "@/lib/specimenMedia";

type Props = {
  species: Species;
  stage: GameMasteryRecord["stage"];
  mastery: GameMasteryRecord;
  lifeEntry: LifeListEntry | null;
  interactive3d?: boolean;
  flipped: boolean;
  onStamp: (type: LifeListSightingType) => void;
  onClearSighting: () => void;
  onLifePatch: (patch: Partial<LifeListEntry>) => void;
};

function rarityTone(rarity: string): string {
  if (rarity === "Apex") return "text-[var(--accent-coral)]";
  if (rarity === "Rare") return "text-[var(--accent-brass)]";
  if (rarity === "Uncommon") return "text-[var(--accent-emerald)]";
  return "text-[var(--ink-secondary)]";
}

function rarityClass(rarity: string): string {
  if (rarity === "Apex") return "is-apex";
  if (rarity === "Rare") return "is-rare";
  if (rarity === "Uncommon") return "is-uncommon";
  return "is-common";
}

export function SpecimenFlipCard({
  species,
  stage,
  mastery,
  lifeEntry,
  interactive3d = false,
  flipped,
  onStamp,
  onClearSighting,
  onLifePatch,
}: Props) {
  const card = specimenCardModel(species);
  const reduced = prefersReducedMotion();
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [pressedKind, setPressedKind] = useState<"wild" | "zoo" | null>(null);
  const [specimenView, setSpecimenView] = useState<SpecimenStageView>(() => defaultSpecimenView(species));
  const [specimenViewId, setSpecimenViewId] = useState(species.id);
  if (specimenViewId !== species.id) {
    setSpecimenViewId(species.id);
    setSpecimenView(defaultSpecimenView(species));
  }
  const cutoutUrl = specimenCutoutUrl(species);
  const togglePrimary = specimenTogglePrimary(species);
  const year = stampYear(lifeEntry);
  const collected = Boolean(lifeEntry);
  const undiscovered = stage === 1 && !collected;
  const modelUrl = species.media.model3dUrl;
  const show3d = Boolean(interactive3d && modelUrl && !flipped);

  const resetTilt = useCallback(() => {
    const node = sceneRef.current;
    if (!node) return;
    node.style.setProperty("--tilt-x", "0deg");
    node.style.setProperty("--tilt-y", "0deg");
    node.style.setProperty("--sheen-x", "50%");
    node.style.setProperty("--sheen-y", "40%");
  }, []);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || flipped || animating) return;
    const node = sceneRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    node.style.setProperty("--tilt-x", `${((0.5 - py) * 7).toFixed(2)}deg`);
    node.style.setProperty("--tilt-y", `${((px - 0.5) * 9).toFixed(2)}deg`);
    node.style.setProperty("--sheen-x", `${(px * 100).toFixed(1)}%`);
    node.style.setProperty("--sheen-y", `${(py * 100).toFixed(1)}%`);
  };

  const [renderedFlipped, setRenderedFlipped] = useState(flipped);
  if (flipped !== renderedFlipped) {
    setRenderedFlipped(flipped);
    setAnimating(!reduced);
  }

  useEffect(() => {
    if (!animating) return;
    const timer = window.setTimeout(() => setAnimating(false), 340);
    return () => window.clearTimeout(timer);
  }, [animating]);

  const stamp = (type: LifeListSightingType) => {
    setPressedKind(type);
    onStamp(type);
  };

  const onPhotoPicked = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const compressed = await compressFieldPhoto(file);
      onLifePatch({ photoDataUrl: compressed.dataUrl });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not use that photo.");
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div
      ref={sceneRef}
      className="specimen-flip-scene"
      onPointerMove={onPointerMove}
      onPointerDown={resetTilt}
      onPointerLeave={resetTilt}
    >
      <div
        className={`specimen-flip-card ${rarityClass(card.rarity)} ${flipped ? "is-flipped" : ""} ${
          animating ? "is-animating" : "is-settled"
        } ${stage === 3 ? "is-foil" : ""} ${reduced ? "is-reduced" : ""}`}
        data-testid="specimen-flip-card"
        data-flipped={flipped ? "true" : "false"}
        data-settled={animating ? "false" : "true"}
        data-stage={stage}
        data-realm={species.realm}
        data-rarity={card.rarity}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget) setAnimating(false);
        }}
      >
        <article
          className="specimen-flip-face"
          aria-hidden={flipped}
          data-testid="specimen-card-front"
        >
          {!reduced && !flipped ? <span className="specimen-flip-sheen" aria-hidden="true" /> : null}
          <span className="specimen-realm-rule" aria-hidden="true" />
          <header className="flex items-start justify-between gap-2 px-3.5 pt-3">
            <div className="min-w-0">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--ink-muted)]">
                {card.catalogLabel}
              </p>
              <p className="mt-0.5 truncate text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
                {species.fieldNote.order} · {species.fieldNote.family}
              </p>
            </div>
            <p
              className={`max-w-[9.75rem] shrink-0 text-right text-[length:var(--text-2xs)] font-semibold leading-snug tracking-[0.06em] ${rarityTone(card.rarity)}`}
            >
              {card.stats.iucnLabel.toUpperCase()} · {card.rarity.toUpperCase()}
            </p>
          </header>
          <div className="px-3.5 pt-2">
            <h3 className="font-serif text-[1.45rem] leading-tight text-[var(--ink-primary)]">{species.commonName}</h3>
            <p className="text-sm italic text-[var(--ink-secondary)]">{species.binomial}</p>
            <p className="mt-0.5 text-[length:var(--text-xs)] tracking-[0.06em] text-[var(--accent-emerald)]">
              {species.realm} · {species.biomeCue}
            </p>
          </div>
          <div
            className={`specimen-plate-stage mx-3.5 mt-3 rounded-xl ${
              undiscovered && !show3d ? "is-undiscovered" : ""
            }`}
            data-testid="specimen-plate-stage"
          >
            {show3d && modelUrl && specimenView === "3d" ? (
              <div className="relative h-[13.5rem] w-full">
                <LazySpecimenViewer3D
                  speciesId={species.id}
                  modelUrl={modelUrl}
                  photoUrl={species.media.photoUrl || species.media.photoThumbUrl}
                  commonName={species.commonName}
                  enabled
                  inspect
                  hideInspectBadge
                  hideRotateHint
                  fill
                  pageScroll
                  onInspect={() => undefined}
                />
                <span
                  className="specimen-stage-badge pointer-events-none absolute bottom-3 left-3"
                  data-testid="specimen-rotate-badge"
                >
                  3D · DRAG TO ROTATE
                </span>
              </div>
            ) : (
              <div className="relative h-[13.5rem] w-full">
                {cutoutUrl && specimenView === "plate" && !undiscovered ? (
                  <SpecimenCutoutPlate
                    src={cutoutUrl}
                    alt={species.commonName}
                    speciesId={species.id}
                    className="h-full w-full"
                  />
                ) : (
                  <SpecimenPhoto
                    speciesId={species.id}
                    src={species.media.photoUrl || species.media.photoThumbUrl}
                    alt={undiscovered ? `${species.commonName} undiscovered field plate` : species.commonName}
                    variant="cover"
                    className="h-full w-full"
                  />
                )}
                {cutoutUrl && specimenView === "plate" && !undiscovered ? null : (
                  <span className="specimen-media-vignette" aria-hidden="true" />
                )}
                <span className="specimen-stage-badge pointer-events-none absolute bottom-3 left-3">
                  {undiscovered
                    ? "UNDISCOVERED"
                    : specimenView === "plate"
                      ? "CUTOUT PLATE"
                      : species.media.model3dUrl
                        ? "3D SPECIMEN"
                        : "2D FIELD PLATE"}
                </span>
              </div>
            )}
            {togglePrimary && !flipped && !undiscovered ? (
              <div className="px-3 pb-2">
                <SpecimenViewToggle primary={togglePrimary} view={specimenView} onView={setSpecimenView} />
              </div>
            ) : null}
            {lifeEntry ? (
              <PassportSeal
                kind={lifeEntry.sightingType === "zoo" ? "zoo" : "wild"}
                year={year}
                pressed={pressedKind === lifeEntry.sightingType}
                testId="specimen-life-stamp"
              />
            ) : null}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 px-3.5">
            <div className="specimen-stat-tile">
              <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">ELEVATION</p>
              <p className="mt-1 text-sm text-[var(--ink-primary)]">{card.stats.elevation}</p>
            </div>
            <div className="specimen-stat-tile">
              <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">RANGE</p>
              <p className="mt-1 text-sm text-[var(--ink-primary)]">{card.stats.rangeFootprint}</p>
            </div>
            <div className="specimen-stat-tile">
              <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">ROLE</p>
              <p className="mt-1 text-sm text-[var(--ink-primary)]">{card.stats.trophicRole}</p>
            </div>
            <div className="specimen-stat-tile">
              <p className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">CONSERVATION</p>
              <p className="mt-1 text-sm text-[var(--ink-primary)]">{card.stats.iucnLabel}</p>
              <div className="specimen-iucn-pips" aria-label={`IUCN ${card.stats.iucnCode ?? "unverified"}`}>
                {IUCN_PIP_CODES.map((code) => (
                  <span
                    key={code}
                    className={`specimen-iucn-pip ${card.stats.iucnCode === code ? "is-active" : ""}`}
                    title={code}
                  />
                ))}
              </div>
            </div>
          </div>
          <footer className="mt-auto flex items-center justify-between gap-2 px-3.5 py-3">
            <p className="text-[length:var(--text-2xs)] tracking-[0.12em] text-[var(--ink-muted)]">WALLACEA · FIELD PLATE</p>
          </footer>
        </article>

        <article
          className="specimen-flip-face specimen-flip-face-back"
          aria-hidden={!flipped}
          data-testid="specimen-card-back"
        >
          <span className="specimen-realm-rule" aria-hidden="true" />
          <header className="px-3.5 pt-3">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
              YOUR FIELD RECORD
            </p>
            <h3 className="mt-1 font-serif text-xl text-[var(--ink-primary)]">{species.commonName}</h3>
          </header>

          <section className="mx-3.5 mt-3 rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-3">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">
              SEEN IN REAL LIFE
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="life-stamp-wild"
                aria-pressed={lifeEntry?.sightingType === "wild"}
                onClick={() => stamp("wild")}
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-medium ${
                  lifeEntry?.sightingType === "wild"
                    ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]"
                    : "border border-[var(--border-control)] text-[var(--ink-primary)]"
                }`}
              >
                Wild
              </button>
              <button
                type="button"
                data-testid="life-stamp-zoo"
                aria-pressed={lifeEntry?.sightingType === "zoo"}
                onClick={() => stamp("zoo")}
                className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-medium ${
                  lifeEntry?.sightingType === "zoo"
                    ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]"
                    : "border border-[var(--border-control)] text-[var(--ink-primary)]"
                }`}
              >
                Zoo / Sanctuary
              </button>
            </div>
            {lifeEntry ? (
              <button
                type="button"
                data-testid="life-stamp-clear"
                onClick={onClearSighting}
                className="mt-2 inline-flex min-h-11 cursor-pointer items-center text-sm text-[var(--ink-secondary)]"
              >
                Clear stamp
              </button>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">Tap Wild or Zoo to stamp this plate. No other fields required.</p>
            )}

            <FieldPhotoPicker
              disabled={!lifeEntry}
              busy={photoBusy}
              error={photoError}
              photoDataUrl={lifeEntry?.photoDataUrl}
              speciesName={species.commonName}
              stamp={
                lifeEntry ? (
                  <PassportSeal
                    kind={lifeEntry.sightingType === "zoo" ? "zoo" : "wild"}
                    year={year}
                    size="sm"
                    decorative
                  />
                ) : null
              }
              onPick={(file) => {
                void onPhotoPicked(file);
              }}
              onRemove={() => onLifePatch({ photoDataUrl: undefined })}
            />

            <label className="mt-3 block text-sm text-[var(--ink-secondary)]">
              Date or year
              <input
                data-testid="life-date-input"
                type="text"
                value={lifeEntry?.sightedDate ?? ""}
                disabled={!lifeEntry}
                onChange={(event) => onLifePatch({ sightedDate: event.target.value })}
                placeholder="2026 or 2026-06-14"
                className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)] disabled:cursor-not-allowed"
              />
            </label>
            <label className="mt-2 block text-sm text-[var(--ink-secondary)]">
              Location
              <input
                data-testid="life-location-input"
                type="text"
                value={lifeEntry?.location ?? ""}
                disabled={!lifeEntry}
                onChange={(event) => onLifePatch({ location: event.target.value })}
                placeholder="Lake Harriet, Minneapolis, MN"
                className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)] disabled:cursor-not-allowed"
              />
            </label>
            <label className="mt-2 block text-sm text-[var(--ink-secondary)]">
              Field note
              <input
                data-testid="life-note-input"
                type="text"
                value={lifeEntry?.note ?? ""}
                disabled={!lifeEntry}
                onChange={(event) => onLifePatch({ note: event.target.value })}
                placeholder="One line from the day"
                className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)] disabled:cursor-not-allowed"
              />
            </label>
          </section>

          <section className="mx-3.5 mt-3 rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-3" data-testid="specimen-game-mastery">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">
              GAME MASTERY
            </p>
            <dl className="mt-2 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="text-[length:var(--text-2xs)] text-[var(--ink-muted)]">First sighted</dt>
                <dd className="text-[var(--ink-primary)]">{formatSightedDate(mastery.firstSighted)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[length:var(--text-2xs)] text-[var(--ink-muted)]">Best pin</dt>
                <dd className="text-[var(--ink-primary)]">
                  {mastery.bestPinPercent == null ? "—" : `${mastery.bestPinPercent}%`}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[length:var(--text-2xs)] text-[var(--ink-muted)]">Sightings</dt>
                <dd className="text-[var(--ink-primary)]">{mastery.sightings}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm text-[var(--ink-secondary)]" data-testid="mastery-progress-copy">
              {mastery.earned}/3 → Foil Plate at 3/3
            </p>
            <div
              className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--track-bg)]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={3}
              aria-valuenow={mastery.earned}
              aria-label="Cross-mode mastery"
            >
              <div
                className="h-full bg-[var(--accent-brass)]"
                style={{ width: `${(mastery.earned / 3) * 100}%` }}
              />
            </div>
            <ul className="mt-2 space-y-1 text-sm text-[var(--ink-secondary)]">
              {mastery.checks.map((check) => (
                <li key={check.id}>
                  {check.earned ? "●" : "○"} {check.label}
                </li>
              ))}
            </ul>
          </section>

          <section className="mx-3.5 mt-3 mb-3 rounded-2xl border border-[var(--border-subtle)] bg-black/20 p-3">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--ink-muted)]">WHY HERE?</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">{species.whyHere}</p>
            <p className="mt-3 text-[length:var(--text-xs)] text-[var(--ink-muted)]">
              {species.fieldNote.order} · {species.fieldNote.family} · {species.fieldNote.biome} ·{" "}
              {species.media.model3dUrl ? "3D Mesh" : "2D Plate"}
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
