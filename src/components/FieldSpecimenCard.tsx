"use client";

import { BirdWaveform } from "@/components/BirdWaveform";
import { SpecimenImage } from "@/components/SpecimenImage";
import {
  conservationTone,
  specimenEcologicalTrait,
  taxonBadgeLabel,
} from "@/domain/specimenCard";
import type { Species } from "@/domain/types";

type Props = {
  species: Species;
  showPhoto: boolean;
  playingSong: boolean;
  onInspectPhoto: () => void;
  variant: "dock" | "sheet";
};

export function FieldSpecimenCard({ species, showPhoto, playingSong, onInspectPhoto, variant }: Props) {
  const trait = specimenEcologicalTrait(species);
  const modelSlot = species.media.model3dUrl;

  return (
    <article
      data-testid={variant === "dock" ? "field-specimen-card" : "field-specimen-sheet-card"}
      className="w-full"
    >
      <div
        data-testid="specimen-media-slot"
        data-model-slot={modelSlot ? "ready" : "photo"}
        className="relative overflow-hidden rounded-xl border border-[#e8e3d5]/12 bg-black/30"
      >
        {showPhoto ? (
          <button
            type="button"
            onClick={onInspectPhoto}
            aria-label={`Inspect ${species.commonName} photo`}
            className="group relative block aspect-[4/3] w-full"
          >
            <SpecimenImage
              src={species.media.photoUrl}
              alt={species.commonName}
              className="aspect-[4/3] h-full w-full object-cover"
            />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
              Click to inspect
            </span>
          </button>
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 px-4">
            <BirdWaveform playing={playingSong} className="h-24 w-full rounded-lg bg-black/30" />
            <p className="text-xs tracking-[0.08em] text-[var(--ink-secondary)]">Listen, then place the singer</p>
          </div>
        )}
      </div>

      <h2 className="font-serif mt-3 text-xl leading-tight text-[var(--ink-primary)]">{species.commonName}</h2>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className="rounded-full border border-[#e8e3d5]/15 px-2 py-0.5 text-[11px] tracking-[0.04em] text-[var(--ink-secondary)]">
          {taxonBadgeLabel(species.taxon)}
        </span>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] tracking-[0.04em] ${conservationTone(species.conservation)}`}>
          {species.conservation}
        </span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">{species.fieldHook}</p>
      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">{trait}</p>
    </article>
  );
}
