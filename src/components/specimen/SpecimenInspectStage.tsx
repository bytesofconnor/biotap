"use client";

import { useState } from "react";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import { SpecimenViewToggle } from "@/components/specimen/SpecimenViewToggle";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";
import {
  defaultSpecimenView,
  specimenCutoutUrl,
  specimenPhotoCreditLine,
  specimenTogglePrimary,
  type SpecimenStageView,
} from "@/lib/specimenMedia";

type Props = {
  species: Species;
  className?: string;
  stageClassName?: string;
  photoSrc?: string;
  allow3d?: boolean;
  onInspect3d?: () => void;
};

export function SpecimenInspectStage({ species, className, stageClassName, photoSrc, allow3d = true, onInspect3d }: Props) {
  const modelUrl = allow3d ? species.media.model3dUrl : undefined;
  const cutoutUrl = specimenCutoutUrl(species);
  const fallbackView: SpecimenStageView = modelUrl ? "3d" : defaultSpecimenView(species);
  const [view, setView] = useState<SpecimenStageView>(fallbackView);
  const [viewSpeciesId, setViewSpeciesId] = useState(species.id);
  if (viewSpeciesId !== species.id) {
    setViewSpeciesId(species.id);
    setView(fallbackView);
  }

  const togglePrimary = modelUrl ? "3d" : specimenTogglePrimary(species);
  const photo = photoSrc || species.media.photoUrl;

  return (
    <div className={`flex min-h-0 flex-col ${className ?? ""}`}>
      <div className={`relative min-h-0 w-full overflow-hidden ${stageClassName ?? "h-full"}`}>
        {modelUrl && view === "3d" ? (
          <LazySpecimenViewer3D
            key={species.id}
            speciesId={species.id}
            modelUrl={modelUrl}
            photoUrl={photo}
            commonName={species.commonName}
            enabled
            inspect
            hideInspectBadge
            fill
            pageScroll
            onInspect={onInspect3d ?? (() => undefined)}
          />
        ) : cutoutUrl && view === "plate" ? (
          <SpecimenCutoutPlate src={cutoutUrl} alt={species.commonName} speciesId={species.id} className="h-full w-full" />
        ) : (
          <SpecimenPhoto
            speciesId={species.id}
            src={photo}
            alt={species.commonName}
            variant="plate"
            className="h-full w-full"
          />
        )}
      </div>
      {togglePrimary ? (
        <SpecimenViewToggle primary={togglePrimary} view={view} onView={setView} wide />
      ) : null}
      <p
        data-testid="specimen-photo-credit"
        className="mt-2 text-center text-[11px] leading-snug tracking-[0.02em] text-[var(--ink-muted)]"
      >
        {specimenPhotoCreditLine(species)}
      </p>
    </div>
  );
}
