"use client";

import { AccessibleDialog } from "@/components/AccessibleDialog";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";

type Props = {
  species: Species | null;
  onClose: () => void;
};

export function ConnectionsInspect({ species, onClose }: Props) {
  const open = Boolean(species);
  const titleId = "connections-inspect-title";

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      className="topo-card relative z-[1] w-full max-w-md rounded-[24px] p-4"
    >
      {species ? (
        <div data-testid="connections-inspect-sheet">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--accent-brass)]">
                SPECIMEN INSPECT
              </p>
              <h2 id={titleId} className="font-serif mt-1 text-2xl leading-tight text-[var(--ink-primary)]">
                {species.commonName}
              </h2>
              <p className="mt-1 text-sm italic text-[var(--ink-secondary)]">{species.binomial}</p>
            </div>
            <button
              type="button"
              data-testid="connections-inspect-close"
              aria-label="Close specimen inspect"
              onClick={onClose}
              className="btn-ghost inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg"
            >
              ×
            </button>
          </div>

          <div className="relative mt-3 h-[min(42vh,280px)] overflow-hidden rounded-[20px] bg-[#0c1611]">
            {species.media.model3dUrl ? (
              <LazySpecimenViewer3D
                speciesId={species.id}
                modelUrl={species.media.model3dUrl}
                photoUrl={species.media.photoUrl}
                commonName={species.commonName}
                enabled
                inspect
                onInspect={() => undefined}
                hideInspectBadge
                fill
                pageScroll
              />
            ) : (
              <SpecimenPhoto
                speciesId={species.id}
                src={species.media.photoUrl}
                alt={species.commonName}
                variant="plate"
                className="h-full w-full"
              />
            )}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-2xl bg-black/20 px-3 py-2">
              <dt className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">REALM</dt>
              <dd className="mt-0.5 text-[var(--ink-primary)]">{species.realm}</dd>
            </div>
            <div className="rounded-2xl bg-black/20 px-3 py-2">
              <dt className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">GROUP</dt>
              <dd className="mt-0.5 text-[var(--ink-primary)]">{species.taxon}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm leading-snug text-[var(--ink-secondary)]">{species.fieldHook}</p>
        </div>
      ) : null}
    </AccessibleDialog>
  );
}
