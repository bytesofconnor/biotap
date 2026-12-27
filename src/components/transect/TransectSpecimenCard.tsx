"use client";

import { useState } from "react";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";
import { useInspectCopy } from "@/lib/inspectCopy";
import styles from "@/components/transect/transect.module.css";

type Props = {
  species: Species;
  habitatClue: string;
  prefer3d: boolean;
  onPrefer3d: (next: boolean) => void;
};

export function TransectSpecimenCard({
  species,
  habitatClue,
  prefer3d,
  onPrefer3d,
}: Props) {
  const modelUrl = species.media.model3dUrl;
  const canShow3d = Boolean(modelUrl && prefer3d);
  const inspectCopy = useInspectCopy();
  const [inspecting, setInspecting] = useState(false);
  const [inspectSpeciesId, setInspectSpeciesId] = useState(species.id);
  if (inspectSpeciesId !== species.id) {
    setInspectSpeciesId(species.id);
    setInspecting(false);
  }

  return (
    <article
      className={`${styles.card} topo-card flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[24px] p-2`}
      data-testid="transect-species-card"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[18px] bg-black/30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background: "radial-gradient(circle at 50% 28%, rgba(242, 214, 150, 0.22) 0%, rgba(12, 22, 18, 0) 58%)",
          }}
        />
        {canShow3d && modelUrl ? (
          <LazySpecimenViewer3D
            key={species.id}
            speciesId={species.id}
            modelUrl={modelUrl}
            photoUrl={species.media.photoUrl}
            commonName={species.commonName}
            enabled
            inspect={inspecting}
            onInspect={() => setInspecting(true)}
            hideInspectBadge
            fill
            pageScroll={!inspecting}
          />
        ) : (
          <button
            type="button"
            className="relative block h-full w-full cursor-pointer"
            aria-label={`${inspectCopy}: ${species.commonName} photo`}
            onClick={() => setInspecting((value) => !value)}
          >
            <SpecimenPhoto
              speciesId={species.id}
              src={species.media.photoUrl}
              alt={species.commonName}
              variant="plate"
              className={`h-full w-full ${inspecting ? "scale-110" : ""}`}
            />
          </button>
        )}
        {!inspecting ? (
          <button
            type="button"
            data-testid="transect-inspect"
            className="absolute right-2 bottom-2 z-[3] inline-flex min-h-11 cursor-pointer items-center rounded-full bg-black/55 px-3 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
            onClick={() => setInspecting(true)}
          >
            {inspectCopy}
          </button>
        ) : (
          <button
            type="button"
            data-testid="transect-inspect-close"
            className="absolute right-2 bottom-2 z-[3] inline-flex min-h-11 cursor-pointer items-center rounded-full bg-black/55 px-3 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
            onClick={() => setInspecting(false)}
          >
            Done
          </button>
        )}
      </div>

      <div className={`mt-2 min-w-0 shrink-0 px-1 ${inspecting ? "hidden" : ""}`}>
        <h2 className="font-serif text-lg leading-tight text-[var(--ink-primary)] md:text-xl" data-testid="transect-species-name" style={{ overflowWrap: "anywhere" }}>
          {species.commonName}
        </h2>
        <p className="mt-1 text-sm leading-snug text-[var(--ink-secondary)]" data-testid="transect-clue">
          {habitatClue}
        </p>
        {modelUrl ? (
          <div
            className="mt-2 grid w-full grid-cols-2 rounded-full border border-white/10 bg-white/5 p-0.5"
            data-testid="transect-view-toggle"
            role="group"
            aria-label="Specimen view"
          >
            <button
              type="button"
              data-testid="transect-toggle-3d"
              aria-pressed={prefer3d}
              className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-2 text-sm ${
                prefer3d ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
              }`}
              onClick={() => onPrefer3d(true)}
            >
              3D
            </button>
            <button
              type="button"
              data-testid="transect-toggle-photo"
              aria-pressed={!prefer3d}
              className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-2 text-sm ${
                !prefer3d ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
              }`}
              onClick={() => onPrefer3d(false)}
            >
              Photo
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
