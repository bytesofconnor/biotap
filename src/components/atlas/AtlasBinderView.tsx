"use client";

import { useMemo, useState } from "react";
import { SpecimenBinderCard } from "@/components/cards/SpecimenBinderCard";
import { SPECIES_CATALOG } from "@/data";
import type { Species } from "@/domain/types";
import type { LifeListMap } from "@/lib/lifeList";
import {
  cardStageForSpecies,
  rarityForSpecies,
  type GameHistorySnapshot,
} from "@/lib/specimenCards";

const FILTERS = ["All", "3D Models", "Apex & Rare", "Mastered", "Seen in Real Life"] as const;
type BinderFilter = (typeof FILTERS)[number];

const CHIP =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)]";

type Props = {
  history: GameHistorySnapshot;
  lifeList: LifeListMap;
  onOpen: (species: Species) => void;
};

export function AtlasBinderView({ history, lifeList, onOpen }: Props) {
  const [filter, setFilter] = useState<BinderFilter>("All");
  const [query, setQuery] = useState("");
  const [biome, setBiome] = useState("All");

  const biomes = useMemo(() => {
    const set = new Set(SPECIES_CATALOG.map((species) => species.biomeCue).filter(Boolean));
    return ["All", ...[...set].sort((a, b) => a.localeCompare(b))];
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SPECIES_CATALOG.filter((species) => {
      if (needle) {
        const hay = `${species.commonName} ${species.binomial} ${species.fieldNote.family}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (biome !== "All" && species.biomeCue !== biome) return false;
      const stage = cardStageForSpecies(species.id, history);
      const rarity = rarityForSpecies(species);
      if (filter === "3D Models" && !species.media.model3dUrl) return false;
      if (filter === "Apex & Rare" && rarity !== "Apex" && rarity !== "Rare") return false;
      if (filter === "Mastered" && stage !== 3) return false;
      if (filter === "Seen in Real Life" && !lifeList[species.id]) return false;
      return true;
    });
  }, [biome, filter, history, lifeList, query]);

  return (
    <section className="min-w-0" data-testid="atlas-binder-view">
      <div className="topo-card rounded-[24px] p-4">
        <h2 className="font-serif text-[length:var(--text-xl)]">Specimen Binder</h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          All {SPECIES_CATALOG.length} plates stay browsable. Frosted plates mark species you have not yet sighted in play.
        </p>
        <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="binder-species-search">
          Search binder
          <input
            id="binder-species-search"
            data-testid="binder-species-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, binomial, or family"
            autoComplete="off"
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Binder filters">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={filter === item}
              data-testid={`binder-filter-${item.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              onClick={() => setFilter(item)}
              className={`${CHIP} ${
                filter === item ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="binder-biome-filter">
          Biome
          <select
            id="binder-biome-filter"
            data-testid="binder-biome-filter"
            value={biome}
            onChange={(event) => setBiome(event.target.value)}
            className="mt-2 min-h-11 w-full cursor-pointer rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
          >
            {biomes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm text-[var(--ink-secondary)]" data-testid="binder-visible-count">
        {visible.length} plates
      </p>
      {visible.length === 0 ? (
        <div className="topo-card mt-3 rounded-[24px] p-4">
          <p className="font-serif text-xl">No plates match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setFilter("All");
              setQuery("");
              setBiome("All");
            }}
            className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
          >
            Clear binder filters
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((species) => (
            <SpecimenBinderCard
              key={species.id}
              species={species}
              stage={cardStageForSpecies(species.id, history)}
              lifeEntry={lifeList[species.id] ?? null}
              onOpen={() => onOpen(species)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
