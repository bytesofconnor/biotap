"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PassportSeal } from "@/components/cards/PassportSeal";
import { SpecimenBinderCard } from "@/components/cards/SpecimenBinderCard";
import { SPECIES_BY_ID, SPECIES_CATALOG } from "@/data";
import { WWF_REALMS, type BiogeographicRealm, type Species } from "@/domain/types";
import type { LifeListMap } from "@/lib/lifeList";
import {
  cardStageForSpecies,
  rarityForSpecies,
  type GameHistorySnapshot,
  type SpecimenRarity,
} from "@/lib/specimenCards";
import type { AtlasSpeciesFilter } from "@/components/atlas/AtlasViewSwitcher";

const STATUS_FILTERS: Array<{ id: AtlasSpeciesFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "discovered", label: "Discovered" },
  { id: "seen", label: "Seen IRL" },
];

const RARITIES: Array<SpecimenRarity | "All"> = ["All", "Common", "Uncommon", "Rare", "Apex"];

const CHIP =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)]";

/** First binder page. Later pages load on demand so the atlas does not mount every card at once. */
const BINDER_PAGE_SIZE = 48;

type Props = {
  history: GameHistorySnapshot;
  lifeList: LifeListMap;
  initialFilter?: AtlasSpeciesFilter;
  onOpen: (species: Species) => void;
  onFilterChange?: (filter: AtlasSpeciesFilter) => void;
};

export function AtlasBinderView({
  history,
  lifeList,
  initialFilter = "all",
  onOpen,
  onFilterChange,
}: Props) {
  const [filter, setFilter] = useState<AtlasSpeciesFilter>(initialFilter);
  const [filterSeed, setFilterSeed] = useState(initialFilter);
  if (filterSeed !== initialFilter) {
    setFilterSeed(initialFilter);
    setFilter(initialFilter);
  }
  const [query, setQuery] = useState("");
  const [biome, setBiome] = useState("All");
  const [realm, setRealm] = useState<BiogeographicRealm | "All">("All");
  const [rarity, setRarity] = useState<SpecimenRarity | "All">("All");
  const [shownCount, setShownCount] = useState(BINDER_PAGE_SIZE);
  const pageKey = `${biome}|${filter}|${query}|${rarity}|${realm}`;
  const [pageSeed, setPageSeed] = useState(pageKey);
  if (pageSeed !== pageKey) {
    setPageSeed(pageKey);
    setShownCount(BINDER_PAGE_SIZE);
  }
  const seenCount = Object.keys(lifeList).length;

  const biomes = useMemo(() => {
    const set = new Set(SPECIES_CATALOG.map((species) => species.biomeCue).filter(Boolean));
    return ["All", ...[...set].sort((a, b) => a.localeCompare(b))];
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return SPECIES_CATALOG.filter((species) => {
      if (needle) {
        const hay = `${species.commonName} ${species.binomial} ${species.fieldNote.family} ${species.realm}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (biome !== "All" && species.biomeCue !== biome) return false;
      if (realm !== "All" && species.realm !== realm) return false;
      const stage = cardStageForSpecies(species.id, history);
      const speciesRarity = rarityForSpecies(species);
      if (rarity !== "All" && speciesRarity !== rarity) return false;
      if (filter === "discovered" && stage === 1) return false;
      if (filter === "seen" && !lifeList[species.id]) return false;
      return true;
    });
  }, [biome, filter, history, lifeList, query, rarity, realm]);

  const discoveries = useMemo(() => {
    if (filter !== "seen") return [];
    const needle = query.trim().toLowerCase();
    return Object.values(lifeList)
      .filter((entry) => !SPECIES_BY_ID[entry.speciesSlug])
      .filter((entry) => {
        if (!needle) return true;
        return `${entry.commonName} ${entry.scientificName}`.toLowerCase().includes(needle);
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [filter, lifeList, query]);

  const rendered = visible.slice(0, shownCount);
  const remaining = Math.max(0, visible.length - rendered.length);

  const chooseFilter = (next: AtlasSpeciesFilter) => {
    setFilter(next);
    onFilterChange?.(next);
  };

  const clearFilters = () => {
    chooseFilter("all");
    setQuery("");
    setBiome("All");
    setRealm("All");
    setRarity("All");
  };

  return (
    <section className="min-w-0" data-testid="atlas-binder-view">
      <div className="topo-card rounded-[var(--radius-card)] p-4" data-testid="atlas-species-view">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-serif text-[length:var(--text-xl)]">Species</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Search the catalog, then filter by status, realm, biome, or rarity.
            </p>
          </div>
          {filter === "seen" ? (
            <Link
              href="/scan"
              data-testid="open-bio-scanner"
              className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
            >
              Open Bio-Scanner
            </Link>
          ) : null}
        </div>
        <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="binder-species-search">
          Search species
          <input
            id="binder-species-search"
            data-testid="binder-species-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, binomial, family, or realm"
            autoComplete="off"
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
          />
        </label>
        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Species status filters">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              aria-label={item.id === "seen" ? `Seen IRL, ${seenCount} stamped` : item.label}
              data-testid={`binder-filter-${item.id === "seen" ? "seen-in-real-life" : item.id}`}
              onClick={() => chooseFilter(item.id)}
              className={`${CHIP} ${
                filter === item.id ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
              }`}
            >
              {item.id === "seen" ? `Seen IRL · ${seenCount}` : item.label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-sm text-[var(--ink-secondary)]" htmlFor="binder-realm-filter">
            Realm
            <select
              id="binder-realm-filter"
              data-testid="binder-realm-filter"
              value={realm}
              onChange={(event) => setRealm(event.target.value as BiogeographicRealm | "All")}
              className="mt-2 min-h-11 w-full cursor-pointer rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
            >
              <option value="All">All realms</option>
              {WWF_REALMS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-[var(--ink-secondary)]" htmlFor="binder-biome-filter">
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
                  {item === "All" ? "All biomes" : item}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-[var(--ink-secondary)]" htmlFor="binder-rarity-filter">
            Rarity
            <select
              id="binder-rarity-filter"
              data-testid="binder-rarity-filter"
              value={rarity}
              onChange={(event) => setRarity(event.target.value as SpecimenRarity | "All")}
              className="mt-2 min-h-11 w-full cursor-pointer rounded-xl border border-[var(--border-control)] bg-black/20 px-3 text-[var(--ink-primary)]"
            >
              {RARITIES.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All rarities" : item}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <p className="mt-3 text-sm text-[var(--ink-secondary)]" data-testid="binder-visible-count">
        {visible.length + discoveries.length} species
      </p>
      {visible.length === 0 && discoveries.length === 0 ? (
        <div className="topo-card mt-3 rounded-[var(--radius-card)] p-4">
          <p className="font-serif text-xl">
            {filter === "seen" ? "No real-life stamps yet." : "No species match these filters."}
          </p>
          {filter === "seen" ? (
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Open any species card, switch to Field Record, and tap Wild or Zoo. A field photo is optional.
            </p>
          ) : null}
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
          >
            Clear species filters
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {discoveries.map((entry) => (
            <article
              key={entry.speciesSlug}
              className="specimen-binder-card is-collected"
              data-testid={`life-list-discovery-${entry.speciesSlug}`}
            >
              <div className="specimen-plate-stage specimen-binder-media relative h-36">
                {entry.photoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={entry.photoDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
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
                <p className="text-[length:var(--text-2xs)] tracking-[0.1em] text-[var(--accent-brass)]">FIELD DISCOVERY</p>
                <p className="font-serif text-lg leading-tight">{entry.commonName}</p>
                <p className="text-xs italic leading-snug text-[var(--ink-secondary)]">{entry.scientificName}</p>
              </div>
            </article>
          ))}
          {rendered.map((species) => (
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
      {remaining > 0 ? (
        <button
          type="button"
          data-testid="binder-show-more"
          onClick={() => setShownCount((count) => count + BINDER_PAGE_SIZE)}
          className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
        >
          Show more species
        </button>
      ) : null}
    </section>
  );
}

export { AtlasBinderView as AtlasSpeciesView };
