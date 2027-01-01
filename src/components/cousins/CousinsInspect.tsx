"use client";

import { AccessibleDialog } from "@/components/AccessibleDialog";
import { SpecimenTurntable } from "@/components/cousins/SpecimenTurntable";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { CousinsSpecimen } from "@/data/cousinsSpecies";

type Props = {
  species: CousinsSpecimen | null;
  preferPhoto: boolean;
  revealed: boolean;
  onClose: () => void;
};

export function CousinsInspect({ species, preferPhoto, revealed, onClose }: Props) {
  const titleId = "cousins-inspect-title";
  return (
    <AccessibleDialog
      open={Boolean(species)}
      onClose={onClose}
      labelledBy={titleId}
      className="topo-card relative z-[1] w-full max-w-lg rounded-[var(--radius-card)] p-4"
    >
      {species ? (
        <div data-testid="cousins-inspect-sheet">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 pr-1">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--accent-brass)]">
                SPECIMEN INSPECT
              </p>
              <h2 id={titleId} className="font-serif mt-1 text-2xl leading-tight text-[var(--ink-primary)]">
                {revealed ? species.commonName : "Mystery specimen"}
              </h2>
              <p className="mt-1 text-sm italic text-[var(--ink-secondary)]">
                {revealed ? species.binomial : "Spin the model, then make your call"}
              </p>
            </div>
            <button
              type="button"
              data-testid="cousins-inspect-close"
              aria-label="Close specimen inspect"
              onClick={onClose}
              className="btn-ghost inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg"
            >
              ×
            </button>
          </div>
          <div className="relative mt-3 h-[min(52vh,360px)] overflow-hidden rounded-[var(--radius-lg)] bg-[#0c1611]">
            {species.media.model3dUrl && !preferPhoto ? (
              <SpecimenTurntable
                speciesId={species.id}
                modelUrl={species.media.model3dUrl}
                photoUrl={species.media.photoUrl}
                commonName={revealed ? species.commonName : "Mystery specimen"}
                inspect
              />
            ) : (
              <SpecimenPhoto
                speciesId={species.id}
                src={species.media.photoUrl}
                alt={revealed ? species.commonName : "Mystery specimen"}
                variant="plate"
                className="h-full w-full"
              />
            )}
          </div>
          {revealed ? (
            <p className="mt-3 text-sm text-[var(--ink-secondary)]">
              {species.taxon} · {species.fieldNote.order} · {species.realm}
            </p>
          ) : null}
        </div>
      ) : null}
    </AccessibleDialog>
  );
}
