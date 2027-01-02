"use client";

import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import {
  deepTimePhotoToggle,
  deepTimeShownCredit,
  deepTimeShownImage,
  formatDeepTimeImageCredit,
  type DeepTimeSpecies,
  type DeepTimeSpecimenView,
} from "@/domain/deepTime";

type Props = {
  species: DeepTimeSpecies;
  view: DeepTimeSpecimenView;
  onView: (view: DeepTimeSpecimenView) => void;
  compact?: boolean;
};

export function DeepTimeSpecimenStage({ species, view, onView, compact = false }: Props) {
  const showToggle = deepTimePhotoToggle(species);
  const shown = showToggle ? view : "plate";
  const src = deepTimeShownImage(species, shown);
  const credit = deepTimeShownCredit(species, shown);

  return (
    <div>
      <div className={`deep-time-stage specimen-museum-plate mt-3 ${compact ? "is-compact" : ""}`}>
        <span className="deep-time-chip deep-time-chip-brass absolute left-3 top-3 z-10">{species.timeChip}</span>
        {shown === "plate" ? (
          <SpecimenCutoutPlate
            src={src}
            alt={`${species.common} field plate`}
            speciesId={species.id}
            className="deep-time-plate"
          />
        ) : (
          // Secondary museum photo, only when the plate came from a different source.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`${species.common} museum photo`} className="deep-time-photo" />
        )}
      </div>
      {showToggle ? (
        <div className="specimen-flip-switch mt-2 w-full" role="group" aria-label="Specimen view">
          <button
            type="button"
            className={`specimen-flip-switch-btn ${shown === "plate" ? "is-active" : ""}`}
            onClick={() => onView("plate")}
          >
            Plate
          </button>
          <button
            type="button"
            className={`specimen-flip-switch-btn ${shown === "photo" ? "is-active" : ""}`}
            onClick={() => onView("photo")}
          >
            Photo
          </button>
        </div>
      ) : null}
      <p className="mt-2 text-xs text-[var(--ink-muted)]" data-testid="deep-time-image-credit">
        {formatDeepTimeImageCredit(credit)}
      </p>
    </div>
  );
}
