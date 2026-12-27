"use client";

import Link from "next/link";
import { PassportSeal } from "@/components/cards/PassportSeal";
import { SpecimenBinderCard } from "@/components/cards/SpecimenBinderCard";
import { SPECIES_BY_ID } from "@/data";
import type { Species } from "@/domain/types";
import type { LifeListMap } from "@/lib/lifeList";
import { cardStageForSpecies, type GameHistorySnapshot } from "@/lib/specimenCards";

type Props = {
  history: GameHistorySnapshot;
  lifeList: LifeListMap;
  onOpen: (species: Species) => void;
};

export function AtlasLifeListView({ history, lifeList, onOpen }: Props) {
  const entries = Object.values(lifeList).sort((a, b) => b.updatedAt - a.updatedAt);
  const wild = entries.filter((entry) => entry.sightingType === "wild").length;
  const zoo = entries.filter((entry) => entry.sightingType === "zoo").length;
  const discoveries = entries.filter((entry) => entry.isFieldDiscovery).length;

  return (
    <section className="min-w-0" data-testid="atlas-life-list-view">
      <div className="topo-card rounded-[24px] p-4">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-serif text-[length:var(--text-xl)]">Life List</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Real-life sightings stay separate from game mastery. {wild} wild · {zoo} zoo
              {discoveries > 0 ? ` · ${discoveries} field discoveries` : ""}.
            </p>
          </div>
          <Link
            href="/scan"
            data-testid="open-bio-scanner"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
          >
            Open Bio-Scanner
          </Link>
        </div>
      </div>
      {entries.length === 0 ? (
        <div className="topo-card mt-3 rounded-[24px] p-4">
          <p className="font-serif text-xl">No real-life stamps yet.</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Open any binder plate, flip it, and tap Wild or Zoo. A field photo is optional.
          </p>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {entries.map((entry) => {
            const species = SPECIES_BY_ID[entry.speciesSlug];
            if (!species) {
              return (
                <article
                  key={entry.speciesSlug}
                  className="specimen-binder-card"
                  data-testid={`life-list-discovery-${entry.speciesSlug}`}
                >
                  <div className="specimen-plate-stage specimen-binder-media relative h-36">
                    {entry.photoDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.photoDataUrl}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    ) : null}
                    <span className="specimen-media-vignette" aria-hidden="true" />
                    <PassportSeal
                      kind={entry.sightingType === "zoo" ? "zoo" : "wild"}
                      year={entry.sightedDate?.slice(0, 4) || "2026"}
                      size="sm"
                      decorative
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
                    <p className="text-[length:var(--text-2xs)] tracking-[0.1em] text-[var(--accent-brass)]">
                      FIELD DISCOVERY
                    </p>
                    <p className="font-serif text-lg leading-tight">{entry.commonName}</p>
                    <p className="text-xs italic leading-snug text-[var(--ink-secondary)]">{entry.scientificName}</p>
                  </div>
                </article>
              );
            }
            return (
              <SpecimenBinderCard
                key={entry.speciesSlug}
                species={species}
                stage={cardStageForSpecies(species.id, history)}
                lifeEntry={entry}
                onOpen={() => onOpen(species)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
