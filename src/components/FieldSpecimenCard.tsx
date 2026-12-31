"use client";

import { useState } from "react";
import { BirdWaveform } from "@/components/BirdWaveform";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import { SpecimenViewToggle } from "@/components/specimen/SpecimenViewToggle";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import {
  conservationTone,
  showBinomialOnSpecimenCard,
  specimenEcologicalTrait,
  specimenFieldSpecs,
  taxonBadgeLabel,
} from "@/domain/specimenCard";
import type { Species } from "@/domain/types";
import { useInspectCopy } from "@/lib/inspectCopy";
import { safeExternalHref } from "@/lib/safeUrl";
import {
  defaultSpecimenView,
  specimenCutoutUrl,
  specimenPhotoCreditLine,
  specimenTogglePrimary,
  type SpecimenStageView,
} from "@/lib/specimenMedia";

type Props = {
  species: Species;
  showPhoto: boolean;
  playingSong: boolean;
  onInspectPhoto: () => void;
  variant: "dock" | "sheet";
  specimens3d?: boolean;
  stageActive?: boolean;
  eyebrow?: string;
  title?: string;
  hideInspectBadge?: boolean;
  compact?: boolean;
  hideTitle?: boolean;
  layout?: "default" | "mobile" | "dossier";
  canPlayCall?: boolean;
  onPlayCall?: () => void;
  /** When true, always show binomial (Reveal / Field Guide). */
  revealed?: boolean;
  /** Keep a compact call player beside the specimen when visuals are already visible. */
  listenAlong?: boolean;
  songCredit?: string | null;
  songAttributionUrl?: string | null;
};

function FieldSpecsStrip({
  range,
  earthForce,
  elevation,
  dense,
}: {
  range: string;
  earthForce: string;
  elevation: string;
  dense?: boolean;
}) {
  const cells = [
    { label: "Range", value: range },
    { label: "Earth Force", value: earthForce },
    { label: "Elevation", value: elevation },
  ] as const;

  return (
    <div
      data-testid="specimen-field-specs"
      role="group"
      aria-label="Field specs"
      className={`specimen-field-specs grid grid-cols-3 border border-[#e8e3d5]/14 bg-[rgba(12,22,18,0.55)] ${
        dense ? "mt-2 rounded-xl" : "mt-3 rounded-[14px]"
      }`}
    >
      {cells.map((cell, index) => (
        <div
          key={cell.label}
          className={`specimen-field-specs-cell min-w-0 px-1.5 py-1.5 ${dense ? "sm:px-2" : "px-2 py-2 sm:px-2.5"} ${
            index > 0 ? "border-l border-[#e8e3d5]/12" : ""
          }`}
        >
          <p className="specimen-field-specs-label text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {cell.label}
          </p>
          <p className="specimen-field-specs-value mt-0.5 text-[11px] font-medium leading-snug text-[var(--ink-primary)] tabular-nums sm:text-xs">
            {cell.value}
          </p>
        </div>
      ))}
    </div>
  );
}

export function FieldSpecimenCard({
  species,
  showPhoto,
  playingSong,
  onInspectPhoto,
  variant,
  specimens3d = true,
  stageActive = true,
  eyebrow,
  title,
  hideInspectBadge = false,
  compact = false,
  hideTitle = false,
  layout = "default",
  canPlayCall = false,
  onPlayCall,
  revealed = false,
  listenAlong = false,
  songCredit = null,
  songAttributionUrl = null,
}: Props) {
  const dossier = layout === "dossier";
  const mobile = layout === "mobile" || dossier;
  const stacked = compact || mobile;
  const trait = specimenEcologicalTrait(species);
  const specs = specimenFieldSpecs(species);
  const showBinomial = showBinomialOnSpecimenCard(species, revealed);
  const showHabitat = dossier || (!mobile && !compact);
  const modelUrl = species.media.model3dUrl;
  const cutoutUrl = specimenCutoutUrl(species);
  const togglePrimary = specimenTogglePrimary(species);
  // Each species opens on its primary plate: 3D when a GLB ships, otherwise the
  // cutout field plate. Photo is a per-species choice and does not persist.
  const [view, setView] = useState<SpecimenStageView>(() => defaultSpecimenView(species));
  const [viewSpeciesId, setViewSpeciesId] = useState(species.id);
  if (viewSpeciesId !== species.id) {
    setViewSpeciesId(species.id);
    setView(defaultSpecimenView(species));
  }
  const inspectCopy = useInspectCopy();
  const canShow3d = Boolean(showPhoto && modelUrl && specimens3d && view === "3d" && stageActive);
  const canShowPlate = Boolean(showPhoto && !canShow3d && cutoutUrl && view === "plate");
  const cardPhotoUrl = species.media.photoThumbUrl || species.media.photoUrl;
  const showToggle = Boolean(showPhoto && togglePrimary && (togglePrimary === "plate" || (modelUrl && specimens3d)));

  return (
    <article
      data-testid={variant === "dock" ? "field-specimen-card" : "field-specimen-sheet-card"}
      className={
        dossier
          ? "flex min-h-0 w-full flex-1 flex-col"
          : stacked
            ? "flex h-full min-h-0 w-full flex-col"
            : "w-full"
      }
    >
      <div
        data-testid="specimen-media-slot"
        data-model-slot={modelUrl ? "ready" : cutoutUrl ? "plate" : "photo"}
        className={`relative overflow-hidden bg-black/30 ${
          dossier
            ? "specimen-museum-plate aspect-[4/3] w-full shrink-0"
            : mobile
              ? "h-[clamp(170px,24dvh,210px)] shrink-0 rounded-xl border border-[#e8e3d5]/12"
              : compact
                ? "min-h-0 flex-1 rounded-xl border border-[#e8e3d5]/12"
                : "rounded-xl border border-[#e8e3d5]/12"
        }`}
      >
        {showPhoto ? (
          canShow3d && modelUrl ? (
            <LazySpecimenViewer3D
              speciesId={species.id}
              modelUrl={modelUrl}
              photoUrl={cardPhotoUrl}
              commonName={species.commonName}
              enabled
              onInspect={onInspectPhoto}
              hideInspectBadge={hideInspectBadge}
              fill={stacked}
              onUnavailable={() => setView("photo")}
            />
          ) : (
            <button
              type="button"
              onClick={onInspectPhoto}
              aria-label={`${inspectCopy}: ${species.commonName} ${canShowPlate ? "field plate" : "photo"}`}
              className={`group relative block w-full cursor-pointer ${stacked ? "h-full" : "aspect-[4/3]"}`}
            >
              {canShowPlate && cutoutUrl ? (
                <SpecimenCutoutPlate
                  src={cutoutUrl}
                  alt={species.commonName}
                  speciesId={species.id}
                  className={stacked ? "h-full w-full" : "aspect-[4/3]"}
                />
              ) : (
                <SpecimenPhoto
                  speciesId={species.id}
                  src={cardPhotoUrl}
                  alt={species.commonName}
                  variant="plate"
                  className={stacked ? "h-full w-full" : "aspect-[4/3]"}
                />
              )}
              {!hideInspectBadge && (
                <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
                  {inspectCopy}
                </span>
              )}
            </button>
          )
        ) : (
          <div className={`flex w-full flex-col items-center justify-center gap-2 px-4 ${stacked ? "h-full" : "aspect-[4/3]"}`}>
            <BirdWaveform playing={playingSong} className="h-24 w-full rounded-lg bg-black/30" />
            <p className="text-xs tracking-[0.08em] text-[var(--ink-secondary)]">Listen, then place the singer</p>
          </div>
        )}
        {stacked && showToggle && togglePrimary && (
          <SpecimenViewToggle primary={togglePrimary} view={view} onView={setView} overlay />
        )}
      </div>

      {showToggle && togglePrimary && !stacked && (
        <SpecimenViewToggle primary={togglePrimary} view={view} onView={setView} />
      )}

      {eyebrow && (
        <p className="mt-3 text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">{eyebrow}</p>
      )}
      {!hideTitle && (
        <h2 className={`font-serif leading-tight text-[var(--ink-primary)] ${compact ? "mt-2 text-lg" : `text-xl ${eyebrow ? "mt-1" : "mt-3"}`}`}>
          {title ?? species.commonName}
        </h2>
      )}
      {showBinomial ? (
        <p
          data-testid="specimen-binomial"
          className={`shrink-0 font-serif italic text-[var(--ink-secondary)] ${hideTitle ? "mt-2.5 text-sm" : "mt-1 text-sm"}`}
        >
          {species.binomial}
        </p>
      ) : null}
      <div className={`flex shrink-0 flex-wrap items-center gap-1.5 ${compact ? "mt-2" : "mt-2.5"}`}>
        <span className="rounded-full border border-[#e8e3d5]/15 px-2.5 py-1 text-[11px] tracking-[0.04em] text-[var(--ink-secondary)]">
          {taxonBadgeLabel(species)}
        </span>
        <span className={`rounded-full border px-2.5 py-1 text-[11px] tracking-[0.04em] ${conservationTone(species.conservation)}`}>
          {species.conservation}
        </span>
        {canPlayCall && onPlayCall ? (
          <button
            type="button"
            data-testid="play-call-button"
            onClick={onPlayCall}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#e6a84c] px-3 py-1.5 text-xs font-semibold text-[#1a1408]"
          >
            {playingSong ? "Playing…" : "Play Call"}
          </button>
        ) : null}
      </div>
      {listenAlong && showPhoto && canPlayCall ? (
        <div data-testid="birds-listen-player" className="mt-2 shrink-0">
          <BirdWaveform playing={playingSong} className="h-8 w-full rounded-lg bg-black/25" />
        </div>
      ) : null}
      {songCredit && safeExternalHref(songAttributionUrl) ? (
        <a
          href={safeExternalHref(songAttributionUrl) ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          title={songCredit}
          aria-label={songCredit}
          className="mt-2 block text-[11px] tracking-[0.04em] text-[#c5d2cb] underline-offset-2 hover:underline"
        >
          {songCredit}
        </a>
      ) : songCredit ? (
        <p className="mt-2 text-[11px] tracking-[0.04em] text-[#c5d2cb]">{songCredit}</p>
      ) : null}
      {showPhoto ? (
        <p
          data-testid="specimen-photo-credit"
          className="mt-1.5 shrink-0 text-[11px] leading-snug tracking-[0.02em] text-[var(--ink-muted)]"
        >
          {specimenPhotoCreditLine(species)}
        </p>
      ) : null}
      {dossier ? (
        <div className="shrink-0">
          <p
            data-testid="specimen-clue"
            className="specimen-clue mt-2.5 text-[15px] leading-snug text-[var(--ink-primary)]"
          >
            {species.fieldHook}
          </p>
          <p data-testid="specimen-habitat" className="specimen-clue mt-1 text-sm leading-snug text-[var(--ink-secondary)]">
            {trait}
          </p>
          <FieldSpecsStrip range={specs.range} earthForce={specs.earthForce} elevation={specs.elevation} dense />
        </div>
      ) : mobile ? (
        <p
          data-testid="specimen-clue"
          className="specimen-clue mt-2 text-sm leading-snug text-[var(--ink-primary)]"
        >
          {species.fieldHook}
        </p>
      ) : compact ? (
        <p data-testid="specimen-clue" className="specimen-clue mt-2 text-sm leading-snug text-[var(--ink-primary)]">
          {species.fieldHook}
        </p>
      ) : (
        <>
          <p data-testid="specimen-clue" className="specimen-clue mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">
            {species.fieldHook}
          </p>
          {showHabitat ? (
            <>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{trait}</p>
              <FieldSpecsStrip range={specs.range} earthForce={specs.earthForce} elevation={specs.elevation} />
            </>
          ) : null}
        </>
      )}
    </article>
  );
}
