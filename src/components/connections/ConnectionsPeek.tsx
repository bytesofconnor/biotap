"use client";

import { ConnectionsTaxonGlyph } from "@/components/connections/ConnectionsTaxonGlyph";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { connectionsSilhouetteFor } from "@/domain/connections";
import type { Species } from "@/domain/types";

type Props = {
  species: Species | null;
  detailed?: boolean;
  onClose: () => void;
};

export function ConnectionsPeek({ species, detailed = false, onClose }: Props) {
  if (!species) return null;
  const silhouette = connectionsSilhouetteFor(species);

  return (
    <aside
      data-testid="connections-peek"
      className="connections-peek mb-2 overflow-hidden rounded-[20px] border border-[var(--border-accent)] bg-[#101a14]"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-3 px-3 pt-3">
        <div className="min-w-0">
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--accent-brass)]">
            SPECIMEN PEEK
          </p>
          <h2 className="font-serif mt-0.5 text-xl leading-tight text-[var(--ink-primary)]">{species.commonName}</h2>
          <p className="mt-0.5 text-sm italic text-[var(--ink-secondary)]">{species.binomial}</p>
        </div>
        <button
          type="button"
          data-testid="connections-peek-close"
          aria-label="Close specimen peek"
          onClick={onClose}
          className="btn-ghost inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg"
        >
          ×
        </button>
      </div>
      {detailed ? (
        <div className="relative mx-3 mt-2 h-[min(28vh,168px)] overflow-hidden rounded-[16px] bg-[#0c1611]">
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
            <div className="grid h-full place-items-center text-[var(--accent-brass)]">
              <ConnectionsTaxonGlyph kind={silhouette} />
              <p className="mt-1 text-xs tracking-[0.08em] text-[var(--ink-muted)]">{silhouette.toUpperCase()}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="mx-3 mt-2 flex items-center gap-2 rounded-[16px] bg-[#0c1611] px-3 py-2 text-[var(--accent-brass)]">
          <ConnectionsTaxonGlyph kind={silhouette} />
          <p className="text-xs tracking-[0.08em] text-[var(--ink-muted)]">{silhouette.toUpperCase()} · Inspect for 3D</p>
        </div>
      )}
      <p className="px-3 py-3 text-sm leading-snug text-[var(--ink-secondary)]">{species.fieldHook}</p>
    </aside>
  );
}
