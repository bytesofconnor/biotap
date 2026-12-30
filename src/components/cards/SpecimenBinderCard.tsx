"use client";

import { PassportSeal } from "@/components/cards/PassportSeal";
import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import type { Species } from "@/domain/types";
import { stampYear, type LifeListEntry } from "@/lib/lifeList";
import { specimenCardModel, type CardStage } from "@/lib/specimenCards";
import { specimenCutoutUrl } from "@/lib/specimenMedia";

type Props = {
  species: Species;
  stage: CardStage;
  lifeEntry: LifeListEntry | null;
  onOpen: () => void;
};

function rarityClass(rarity: string): string {
  if (rarity === "Apex") return "is-apex";
  if (rarity === "Rare") return "is-rare";
  if (rarity === "Uncommon") return "is-uncommon";
  return "is-common";
}

export function SpecimenBinderCard({ species, stage, lifeEntry, onOpen }: Props) {
  const card = specimenCardModel(species);
  const year = stampYear(lifeEntry);
  const cutoutUrl = specimenCutoutUrl(species);
  const collected = Boolean(lifeEntry);
  const undiscovered = stage === 1 && !collected;
  const showCutout = Boolean(cutoutUrl && !species.media.model3dUrl && !undiscovered);

  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid={`binder-card-${species.id}`}
      data-realm={species.realm}
      data-rarity={card.rarity}
      data-collected={collected ? "true" : "false"}
      className={`specimen-binder-card min-h-11 w-full cursor-pointer ${rarityClass(card.rarity)} ${
        stage === 3 ? "is-foil" : ""
      } ${collected ? "is-collected" : ""}`}
    >
      <div
        className={`specimen-plate-stage specimen-binder-media relative h-36 ${undiscovered ? "is-undiscovered" : ""}`}
        data-testid={`binder-media-${species.id}`}
      >
        {showCutout && cutoutUrl ? (
          <SpecimenCutoutPlate src={cutoutUrl} alt="" speciesId={species.id} className="h-full w-full" />
        ) : (
          <SpecimenPhoto
            speciesId={species.id}
            src={species.media.photoThumbUrl || species.media.photoUrl}
            alt=""
            variant="cover"
            className="h-full w-full"
          />
        )}
        {showCutout ? null : <span className="specimen-media-vignette" aria-hidden="true" />}
        {lifeEntry ? (
          <PassportSeal
            kind={lifeEntry.sightingType === "zoo" ? "zoo" : "wild"}
            year={year}
            size="sm"
            decorative
          />
        ) : null}
        {lifeEntry?.photoDataUrl ? (
          <span className="specimen-photo-indicator" data-testid={`binder-photo-${species.id}`} aria-hidden="true">
            Photo
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        <p className="flex items-center justify-between gap-2 text-[length:var(--text-2xs)] tracking-[0.1em] text-[var(--ink-muted)]">
          <span>
            {card.catalogLabel} · {card.rarity}
          </span>
          <span className={`specimen-rarity-pips ${rarityClass(card.rarity)}`} aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </p>
        <p className="font-serif text-lg leading-tight text-[var(--ink-primary)]">{species.commonName}</p>
        <p className="text-xs italic leading-snug text-[var(--ink-secondary)]">{species.binomial}</p>
        <p className="text-[length:var(--text-xs)] text-[var(--accent-emerald)]">
          {species.media.model3dUrl ? "3D model" : cutoutUrl ? "Cutout plate" : "2D plate"}
          {collected ? " · Collected" : stage === 3 ? " · Foil" : undiscovered ? " · Undiscovered" : ""}
        </p>
      </div>
    </button>
  );
}
