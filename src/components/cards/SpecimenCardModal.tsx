"use client";

import { useState } from "react";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { SpecimenFlipCard } from "@/components/cards/SpecimenFlipCard";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import type { Species } from "@/domain/types";
import {
  removeLifeListEntry,
  stampLifeListSighting,
  upsertLifeListEntry,
  type LifeListEntry,
  type LifeListSightingType,
} from "@/lib/lifeList";
import { gameMasteryForSpecies, type GameHistorySnapshot } from "@/lib/specimenCards";

type Props = {
  species: Species | null;
  history: GameHistorySnapshot;
  lifeEntry: LifeListEntry | null;
  onClose: () => void;
};

export function SpecimenCardModal({ species, history, lifeEntry, onClose }: Props) {
  const [flipped, setFlipped] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  if (species && openedId !== species.id) {
    setOpenedId(species.id);
    setFlipped(false);
  }

  const mastery = species ? gameMasteryForSpecies(species.id, history) : null;

  const stamp = (type: LifeListSightingType) => {
    if (!species) return;
    stampLifeListSighting({
      speciesSlug: species.id,
      commonName: species.commonName,
      scientificName: species.binomial,
      sightingType: type,
      sightedDate: lifeEntry?.sightedDate,
      location: lifeEntry?.location,
      note: lifeEntry?.note,
      photoDataUrl: lifeEntry?.photoDataUrl,
      photoStorageId: lifeEntry?.photoStorageId,
      isFieldDiscovery: lifeEntry?.isFieldDiscovery,
      taxonomy: {
        order: species.fieldNote.order,
        family: species.fieldNote.family,
      },
    });
  };

  const patch = (next: Partial<LifeListEntry>) => {
    if (!species || !lifeEntry) return;
    upsertLifeListEntry({
      ...lifeEntry,
      ...next,
      speciesSlug: species.id,
      commonName: species.commonName,
      scientificName: species.binomial,
      updatedAt: Date.now(),
    });
  };

  return (
    <AccessibleDialog
      open={Boolean(species)}
      onClose={onClose}
      labelledBy="specimen-card-dialog-title"
      className="topo-card relative z-10 flex h-[min(96dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.5rem))] max-h-[min(96dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.5rem))] w-full max-w-lg flex-col overflow-hidden rounded-[var(--radius-card)]"
    >
      {species && mastery ? (
        <>
          <div className="flex shrink-0 flex-col gap-2 border-b border-[var(--border-subtle)] px-3 py-2 sm:px-4">
            <div className="flex items-center gap-2">
              <h2 id="specimen-card-dialog-title" className="min-w-0 flex-1 font-serif text-xl leading-tight">
                {species.commonName}
              </h2>
              <ModalCloseButton onClick={onClose} testId="specimen-card-close" />
            </div>
            <div
              className="specimen-flip-switch w-full"
              role="group"
              aria-label="Specimen card side"
              data-testid="specimen-flip-switch"
            >
              <button
                type="button"
                aria-pressed={!flipped}
                data-testid="specimen-flip-toggle-back"
                onClick={() => setFlipped(false)}
                className={`specimen-flip-switch-btn flex-1 ${!flipped ? "is-active" : ""}`}
              >
                Specimen
              </button>
              <button
                type="button"
                aria-pressed={flipped}
                data-testid="specimen-flip-toggle"
                onClick={() => setFlipped(true)}
                className={`specimen-flip-switch-btn flex-1 ${flipped ? "is-active" : ""}`}
              >
                Field Record
              </button>
            </div>
          </div>
          <div
            className="specimen-card-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-3"
            data-testid="specimen-card-scroll"
          >
            <SpecimenFlipCard
              species={species}
              stage={mastery.stage}
              mastery={mastery}
              lifeEntry={lifeEntry}
              interactive3d
              flipped={flipped}
              onStamp={stamp}
              onClearSighting={() => removeLifeListEntry(species.id)}
              onLifePatch={patch}
            />
          </div>
        </>
      ) : null}
    </AccessibleDialog>
  );
}
