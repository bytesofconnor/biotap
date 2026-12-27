"use client";

import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";
import { stampYear, type LifeListEntry } from "@/lib/lifeList";
import { specimenCardModel, type CardStage } from "@/lib/specimenCards";

type Props = {
  species: Species;
  stage: CardStage;
  lifeEntry: LifeListEntry | null;
  onOpen: () => void;
};

export function SpecimenBinderCard({ species, stage, lifeEntry, onOpen }: Props) {
  const card = specimenCardModel(species);
  const year = stampYear(lifeEntry);
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid={`binder-card-${species.id}`}
      className={`specimen-binder-card min-h-11 w-full cursor-pointer ${stage === 3 ? "is-foil" : ""}`}
    >
      <div className={`specimen-plate-stage relative h-36 ${stage === 1 ? "is-silhouette" : ""}`}>
        <SpecimenPhoto
          speciesId={species.id}
          src={species.media.photoThumbUrl || species.media.photoUrl}
          alt=""
          variant="plate"
          className="h-full w-full"
        />
        {lifeEntry ? (
          <span className={`specimen-life-stamp ${lifeEntry.sightingType === "zoo" ? "is-zoo" : ""}`}>
            {lifeEntry.sightingType === "zoo" ? "ZOO" : "WILD"} · {year}
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        <p className="text-[length:var(--text-2xs)] tracking-[0.1em] text-[var(--ink-muted)]">
          {card.catalogLabel} · {card.rarity}
        </p>
        <p className="font-serif text-lg leading-tight text-[var(--ink-primary)]">{species.commonName}</p>
        <p className="text-xs italic leading-snug text-[var(--ink-secondary)]">{species.binomial}</p>
        <p className="text-[length:var(--text-xs)] text-[var(--accent-emerald)]">
          {species.media.model3dUrl ? "3D model" : "2D plate"}
          {stage === 3 ? " · Foil" : stage === 1 ? " · Silhouette" : ""}
        </p>
      </div>
    </button>
  );
}
