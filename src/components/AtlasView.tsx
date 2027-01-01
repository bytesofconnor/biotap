"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { DriverIcon } from "@/components/art/BioTapIcons";
import { artDriverId } from "@/components/art/artIds";
import { EarthForcesLegend } from "@/components/EarthForcesLegend";
import { GlobeErrorBoundary } from "@/components/GlobeErrorBoundary";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import { RealmMasteryCard } from "@/components/MasteryDashboard";
import { SpecimenCutoutPlate } from "@/components/specimen/SpecimenCutoutPlate";
import { SpecimenViewToggle } from "@/components/specimen/SpecimenViewToggle";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { AppShell } from "@/components/AppShell";
import { AtlasFieldGuideSheet } from "@/components/AtlasFieldGuideSheet";
import { AtlasSheetDismiss } from "@/components/AtlasSheetDismiss";
import { AtlasJumpPill } from "@/components/AtlasJumpPill";
import { AtlasBinderView } from "@/components/atlas/AtlasBinderView";
import {
  AtlasViewSwitcher,
  parseAtlasArchiveView,
  parseAtlasSpeciesFilter,
  type AtlasArchiveView,
  type AtlasSpeciesFilter,
} from "@/components/atlas/AtlasViewSwitcher";
import { SpecimenCardModal } from "@/components/cards/SpecimenCardModal";
import { ModalCloseButton } from "@/components/ModalCloseButton";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { filterCatalog } from "@/domain/atlas";
import type { BiogeographicRealm, Species, TaxonGroup } from "@/domain/types";
import { TAXON_GROUPS, WWF_REALMS } from "@/domain/types";
import {
  DRIVER_ORDER,
  DRIVERS,
  driverForSpecies,
  forceCategoryForDriver,
  type DriverId,
} from "@/lib/earthForces/drivers";
import {
  readEarthForcesPreference,
  subscribeEarthForces,
  writeEarthForcesPreference,
} from "@/lib/earthForces/preference";
import { readLatLinesPreference, subscribeLatLines } from "@/lib/geo/latitudeGuides";
import { atlasGuideItem, prefersReducedMotion, type AtlasGuideKind } from "@/lib/atlas/fieldGuideCopy";
import { atlasChipForStats, fetchSpeciesStats } from "@/lib/convexSpeciesStats";
import { useGameHistory } from "@/lib/useGameHistory";
import { useLifeList } from "@/lib/useLifeList";
import { usePlayerStore } from "@/lib/player-store";
import {
  defaultSpecimenView,
  specimenCutoutUrl,
  specimenPhotoCreditLine,
  specimenTogglePrimary,
  type SpecimenStageView,
} from "@/lib/specimenMedia";

const FILTER_CHIP =
  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)]";


const DRIVER_SESSION_KEY = "biotap.atlas.driver";

function readAtlasDriver(): DriverId | "all" {
  if (typeof window === "undefined") return "all";
  const stored = window.sessionStorage.getItem(DRIVER_SESSION_KEY);
  if (stored === "all" || DRIVER_ORDER.includes(stored as DriverId)) return stored as DriverId | "all";
  return "all";
}

function subscribeAtlasDriver(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("biotap-atlas-driver", onStoreChange);
  return () => window.removeEventListener("biotap-atlas-driver", onStoreChange);
}

export function AtlasView() {
  const params = useSearchParams();
  const router = useRouter();
  const requested = params.get("species");
  const requestedView = parseAtlasArchiveView(params.get("view"), params.get("tab"));
  const requestedFilter = parseAtlasSpeciesFilter(params.get("filter"), params.get("view"), params.get("tab"));
  const requestedArchiveKey = `${params.get("view") ?? ""}|${params.get("tab") ?? ""}|${params.get("filter") ?? ""}`;
  const [archiveView, setArchiveView] = useState<AtlasArchiveView>(requestedView);
  const [archiveViewParam, setArchiveViewParam] = useState(requestedArchiveKey);
  const [speciesFilter, setSpeciesFilter] = useState<AtlasSpeciesFilter>(requestedFilter);
  if (archiveViewParam !== requestedArchiveKey) {
    setArchiveViewParam(requestedArchiveKey);
    setArchiveView(requestedView);
    setSpeciesFilter(requestedFilter);
  }
  const { atlas } = usePlayerStore();
  const history = useGameHistory();
  const lifeList = useLifeList();
  const [binderSpecies, setBinderSpecies] = useState<Species | null>(null);
  const [realm, setRealm] = useState<BiogeographicRealm | "All">("All");
  const [taxon, setTaxon] = useState<TaxonGroup | "All">("All");
  const [query, setQuery] = useState("");
  const [silhouetteCount, setSilhouetteCount] = useState(24);
  const [silhouetteSeed, setSilhouetteSeed] = useState("All|All||all");
  const driver = useSyncExternalStore(subscribeAtlasDriver, readAtlasDriver, () => "all" as const);
  const [showRealms, setShowRealms] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const latLines = useSyncExternalStore(subscribeLatLines, readLatLinesPreference, () => false);
  const earthForces = useSyncExternalStore(subscribeEarthForces, readEarthForcesPreference, () => false);
  const [guide, setGuide] = useState<{ kind: AtlasGuideKind; highlightId: string | null } | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideClosing, setGuideClosing] = useState(false);
  const [atlasFrameKey, setAtlasFrameKey] = useState(0);
  const [globeOutOfView, setGlobeOutOfView] = useState(false);
  const globeStageRef = useRef<HTMLDivElement | null>(null);
  const guideCloseTimerRef = useRef<number>(0);
  const guideOpenRef = useRef(false);
  const guideClosingRef = useRef(false);
  const [communityChip, setCommunityChip] = useState<string | null>(null);
  const [selected, setSelected] = useState<Species | null>(() => {
    if (!requested) return null;
    try {
      return getSpecies(requested);
    } catch {
      return null;
    }
  });
  const [specimenView, setSpecimenView] = useState<SpecimenStageView>("3d");
  const [specimenViewSpeciesId, setSpecimenViewSpeciesId] = useState<string | null>(null);
  const [clusterIds, setClusterIds] = useState<string[] | null>(null);
  if (selected && specimenViewSpeciesId !== selected.id) {
    setSpecimenViewSpeciesId(selected.id);
    setSpecimenView(defaultSpecimenView(selected));
  }

  const closeSelected = () => {
    // Unmounting LazySpecimenViewer3D runs SpecimenViewer3D cleanup, which
    // disposes the shared WebGL session when no mounts remain (iOS-safe).
    setSelected(null);
  };

  const selectSpecies = (species: Species) => {
    setClusterIds(null);
    setSelected(species);
  };

  useEffect(() => {
    if (!selected?.id) return;
    let cancelled = false;
    void fetchSpeciesStats([selected.id]).then((rows) => {
      if (cancelled) return;
      setCommunityChip(atlasChipForStats(rows[0]));
    });
    return () => {
      cancelled = true;
    };
  }, [selected?.id]);

  const chooseDriver = (next: DriverId | "all") => {
    window.sessionStorage.setItem(DRIVER_SESSION_KEY, next);
    window.dispatchEvent(new Event("biotap-atlas-driver"));
  };

  const discoveredIds = useMemo(() => new Set(atlas.map((entry) => entry.speciesId)), [atlas]);
  const realmTaxon = filterCatalog(SPECIES_CATALOG, realm, taxon);
  const needle = query.trim().toLowerCase();
  const matchesQuery = (species: Species) =>
    !needle ||
    species.commonName.toLowerCase().includes(needle) ||
    species.binomial.toLowerCase().includes(needle);
  const discoveredVisible = realmTaxon.filter((species) => {
    if (!discoveredIds.has(species.id)) return false;
    if (driver === "all") return matchesQuery(species);
    return driverForSpecies(species).driverId === driver && matchesQuery(species);
  });
  const silhouettes = realmTaxon.filter((species) => !discoveredIds.has(species.id) && matchesQuery(species));
  const silhouetteKey = `${realm}|${taxon}|${query}|${driver}`;
  if (silhouetteSeed !== silhouetteKey) {
    setSilhouetteSeed(silhouetteKey);
    setSilhouetteCount(24);
  }
  const visibleSilhouettes = silhouettes.slice(0, silhouetteCount);
  const hiddenSilhouettes = Math.max(0, silhouettes.length - visibleSilhouettes.length);
  const forcesFocus = driver === "all" ? "all" : (forceCategoryForDriver(driver) ?? "all");
  const sheetOpen = Boolean(selected) || guideOpen;
  const showJumpPill = globeOutOfView && !sheetOpen;

  useEffect(() => {
    if (archiveView !== "map") return;
    const node = globeStageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setGlobeOutOfView((entry?.intersectionRatio ?? 1) < 0.12);
      },
      { threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [archiveView]);

  useEffect(() => {
    const view = params.get("view");
    const tab = params.get("tab");
    const filter = params.get("filter");
    const parsedView = parseAtlasArchiveView(view, tab);
    const parsedFilter = parseAtlasSpeciesFilter(filter, view, tab);
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("tab");
    if (parsedView === "map") {
      nextParams.delete("view");
      nextParams.delete("filter");
    } else {
      nextParams.set("view", "species");
      if (parsedFilter === "all") nextParams.delete("filter");
      else nextParams.set("filter", parsedFilter);
    }
    const nextQuery = nextParams.toString();
    if (nextQuery !== params.toString()) {
      router.replace(nextQuery ? `/atlas?${nextQuery}` : "/atlas");
    }
  }, [params, router]);

  useEffect(() => {
    guideOpenRef.current = guideOpen;
    guideClosingRef.current = guideClosing;
  }, [guideOpen, guideClosing]);

  useEffect(() => {
    return () => window.clearTimeout(guideCloseTimerRef.current);
  }, []);

  useEffect(() => {
    if (!showJumpPill) return;
    const root = document.body;
    const previous = root.style.paddingBottom;
    root.style.paddingBottom = "calc(6.75rem + env(safe-area-inset-bottom))";
    return () => {
      root.style.paddingBottom = previous;
    };
  }, [showJumpPill]);

  const openGuide = (kind: AtlasGuideKind, highlightId: string | null = null) => {
    window.clearTimeout(guideCloseTimerRef.current);
    guideClosingRef.current = false;
    guideOpenRef.current = true;
    setGuideClosing(false);
    setGuide({ kind, highlightId });
    setGuideOpen(true);
  };

  const closeGuide = useCallback(() => {
    if (!guideOpenRef.current || guideClosingRef.current) return;
    guideClosingRef.current = true;
    setGuideClosing(true);
    window.clearTimeout(guideCloseTimerRef.current);
    guideCloseTimerRef.current = window.setTimeout(() => {
      guideOpenRef.current = false;
      guideClosingRef.current = false;
      setGuideOpen(false);
      setGuideClosing(false);
    }, prefersReducedMotion() ? 0 : 280);
  }, []);

  const chooseArchiveView = (next: AtlasArchiveView) => {
    setArchiveView(next);
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("tab");
    if (next === "map") {
      nextParams.delete("view");
      nextParams.delete("filter");
    } else {
      nextParams.set("view", "species");
    }
    const query = nextParams.toString();
    router.replace(query ? `/atlas?${query}` : "/atlas");
  };

  const chooseSpeciesFilter = (next: AtlasSpeciesFilter) => {
    setSpeciesFilter(next);
    const nextParams = new URLSearchParams(params.toString());
    nextParams.delete("tab");
    nextParams.set("view", "species");
    if (next === "all") nextParams.delete("filter");
    else nextParams.set("filter", next);
    const query = nextParams.toString();
    router.replace(`/atlas?${query}`);
  };

  const applyGuideFilter = (kind: AtlasGuideKind, id: string) => {
    if (kind === "realm") setRealm((current) => (current === id ? "All" : (id as BiogeographicRealm)));
    if (kind === "taxon") setTaxon((current) => (current === id ? "All" : (id as TaxonGroup)));
    if (kind === "force") chooseDriver(driver === id ? "all" : (id as DriverId));
    closeGuide();
  };

  const jumpToGlobe = () => {
    if (typeof window.scrollTo === "function") {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
    setAtlasFrameKey((value) => value + 1);
  };

  const activeGuideId =
    guide?.kind === "realm" ? (realm === "All" ? null : realm) : guide?.kind === "taxon" ? (taxon === "All" ? null : taxon) : driver === "all" ? null : driver;

  return (
    <AppShell>
      <div className="sticky top-[calc(var(--site-header-offset)+0.35rem)] z-20 mb-3 flex min-w-0 justify-end bg-[color-mix(in_srgb,var(--bg-space)_88%,transparent)] py-1 backdrop-blur-md lg:top-[calc(var(--header-h-lg)+env(safe-area-inset-top,0px)+0.35rem)]">
        <AtlasViewSwitcher view={archiveView} onView={chooseArchiveView} />
      </div>
      {archiveView !== "map" ? (
        <h1 className="sr-only">Field Atlas</h1>
      ) : null}
      {archiveView === "species" ? (
        <AtlasBinderView
          history={history}
          lifeList={lifeList}
          initialFilter={speciesFilter}
          onOpen={setBinderSpecies}
          onFilterChange={chooseSpeciesFilter}
        />
      ) : null}
      {archiveView === "map" ? (
      <div
        className={`grid min-w-0 gap-4 md:grid-cols-[1.4fr_0.8fr] lg:items-start ${
          showJumpPill ? "pb-[calc(6.75rem+env(safe-area-inset-bottom))]" : ""
        }`}
      >
        <section className="topo-card relative flex min-w-0 flex-col overflow-hidden lg:sticky lg:top-[calc(var(--header-h-lg)+0.75rem)] lg:h-[calc(100dvh-6.5rem)]">
          <div
            ref={globeStageRef}
            data-testid="atlas-globe-stage"
            className="relative h-[52dvh] min-h-[360px] md:h-[70dvh] lg:min-h-0 lg:flex-1"
          >
            <GlobeErrorBoundary>
              <GlobeCanvas
                className="absolute inset-0 h-full w-full"
                framing="atlas"
                latLines={latLines}
                earthForces={earthForces}
                earthForcesFocus={forcesFocus}
                showRealms={showRealms}
                atlasFrameKey={atlasFrameKey}
                atlasOverlays={discoveredVisible.map((species) => ({
                  id: species.id,
                  range: species.range,
                  centroid: species.centroid,
                  label: species.commonName,
                }))}
                selectedAtlasId={selected?.id ?? null}
                onAtlasSelect={(speciesId) => {
                  try {
                    selectSpecies(getSpecies(speciesId));
                  } catch {
                    setSelected(null);
                  }
                }}
                onAtlasCluster={(speciesIds) => {
                  setClusterIds(speciesIds);
                }}
              />
            </GlobeErrorBoundary>
            {clusterIds && clusterIds.length > 1 ? (
              <div
                data-testid="atlas-cluster-picker"
                className="absolute inset-x-2 bottom-2 z-20 rounded-2xl border border-[var(--border-default)] bg-[rgba(12,22,18,0.94)] p-2 shadow-[0_12px_32px_rgba(0,0,0,0.4)]"
                role="listbox"
                aria-label={`${clusterIds.length} species here`}
              >
                <div className="mb-1 flex items-center justify-between gap-2 px-1">
                  <p className="text-sm font-medium text-[var(--ink-primary)]">{clusterIds.length} species here</p>
                  <button
                    type="button"
                    aria-label="Close species list"
                    data-testid="atlas-cluster-close"
                    onClick={() => setClusterIds(null)}
                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg text-[var(--ink-primary)]"
                  >
                    ×
                  </button>
                </div>
                <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
                  {clusterIds.map((speciesId) => {
                    let species: Species | null = null;
                    try {
                      species = getSpecies(speciesId);
                    } catch {
                      species = null;
                    }
                    if (!species) return null;
                    return (
                      <button
                        key={species.id}
                        type="button"
                        role="option"
                        aria-selected={selected?.id === species.id}
                        data-testid={`atlas-cluster-option-${species.id}`}
                        onClick={() => selectSpecies(species)}
                        className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl bg-black/25 px-2 py-1.5 text-left"
                      >
                        <SpecimenPhoto
                          speciesId={species.id}
                          src={species.media.photoThumbUrl}
                          alt=""
                          variant="thumb"
                          className="h-10 w-10 shrink-0 rounded-lg"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block font-serif text-[var(--ink-primary)]">{species.commonName}</span>
                          <span className="block truncate text-xs italic text-[var(--ink-muted)]">{species.binomial}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
          <div
            data-testid="atlas-globe-controls"
            className="flex flex-nowrap items-center gap-2 overflow-x-auto border-t border-[var(--border-subtle)] px-3 py-2"
          >
            <button
              type="button"
              aria-pressed={showRealms}
              aria-label="Biogeographic Realms"
              onClick={() => setShowRealms((value) => !value)}
              className={`btn-toggle inline-flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                showRealms ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "hud-panel text-[var(--ink-primary)]"
              }`}
            >
              Realms
            </button>
            <button
              type="button"
              aria-pressed={earthForces}
              aria-label="Earth Forces"
              onClick={() => writeEarthForcesPreference(!earthForces)}
              className={`btn-toggle inline-flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                earthForces ? "bg-[var(--accent-brass-tint)] text-[var(--accent-brass)] border border-[var(--border-accent)]" : "hud-panel text-[var(--ink-primary)]"
              }`}
            >
              Forces
            </button>
            <button
              type="button"
              aria-expanded={keyOpen}
              aria-controls="atlas-globe-key"
              onClick={() => setKeyOpen((value) => !value)}
              className="btn-toggle hud-panel inline-flex min-h-11 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs text-[var(--ink-primary)]"
            >
              Key {keyOpen ? "▴" : "▾"}
            </button>
          </div>
          {keyOpen ? (
            <div
              id="atlas-globe-key"
              data-testid="atlas-globe-key"
              className="flex flex-col gap-2 border-t border-[var(--border-subtle)] px-3 py-3"
            >
              <EarthForcesLegend focus={forcesFocus} className="max-w-none rounded-2xl" />
              <div className="flex flex-wrap gap-1">
                {WWF_REALMS.map((item) => (
                  <span key={item} className="rounded-full bg-white/10 px-2 py-0.5 text-[length:var(--text-xs)] text-[#eef3ee]">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>
        <aside className="flex min-w-0 flex-col gap-3">
          <div className="topo-card min-w-0 overflow-hidden rounded-[var(--radius-card)] p-4">
            <h1 className="font-serif text-[length:var(--text-2xl)]">Field Atlas</h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {atlas.length} of {SPECIES_CATALOG.length} species discovered
            </p>
            <label className="mt-3 block text-sm text-[var(--ink-secondary)]" htmlFor="atlas-species-search">
              Search species
              <input
                id="atlas-species-search"
                data-testid="atlas-species-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Name or scientific name"
                autoComplete="off"
                className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-black/20 px-3 py-2 text-[var(--ink-primary)]"
              />
            </label>
            <div className="mt-3" role="group" aria-label="Filter by biogeographic realm">
              <AtlasFilterHeading label="REALM" infoLabel="Open realm guide" onInfo={() => openGuide("realm")} />
              <div className="mt-2 flex flex-wrap gap-1.5">
              {(["All", ...WWF_REALMS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={realm === item}
                  onClick={() => setRealm(item)}
                  className={`${FILTER_CHIP} ${
                    realm === item ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
              </div>
              {realm !== "All" ? (
                <AtlasActiveStrip
                  label={realm}
                  blurb={atlasGuideItem("realm", realm)?.stripBlurb ?? ""}
                  onLearnMore={() => openGuide("realm", realm)}
                />
              ) : null}
            </div>
            <div className="mt-[14px]" role="group" aria-label="Filter by taxon">
              <AtlasFilterHeading label="TAXON" infoLabel="Open taxon guide" onInfo={() => openGuide("taxon")} />
              <div className="mt-2 flex flex-wrap gap-1.5">
              {(["All", ...TAXON_GROUPS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={taxon === item}
                  onClick={() => setTaxon(item)}
                  className={`${FILTER_CHIP} ${
                    taxon === item ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
              </div>
              {taxon !== "All" ? (
                <AtlasActiveStrip
                  label={taxon}
                  blurb={atlasGuideItem("taxon", taxon)?.stripBlurb ?? ""}
                  onLearnMore={() => openGuide("taxon", taxon)}
                />
              ) : null}
            </div>
            <div className="mt-[14px]" role="group" aria-label="Filter by earth force">
            <AtlasFilterHeading label="EARTH FORCES" infoLabel="Open force guide" onInfo={() => openGuide("force")} />
            <div className="mt-2 flex flex-wrap gap-1.5 pb-1">
              <button
                type="button"
                aria-pressed={driver === "all"}
                onClick={() => chooseDriver("all")}
                className={`${FILTER_CHIP} shrink-0 ${
                  driver === "all" ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
                }`}
              >
                All
              </button>
              {DRIVER_ORDER.map((id) => {
                const meta = DRIVERS[id];
                const total = SPECIES_CATALOG.filter((species) => driverForSpecies(species).driverId === id).length;
                const found = SPECIES_CATALOG.filter(
                  (species) => discoveredIds.has(species.id) && driverForSpecies(species).driverId === id,
                ).length;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={driver === id}
                    onClick={() => chooseDriver(id)}
                    className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[length:var(--text-xs)]"
                    style={{
                      color: driver === id ? "var(--ink-on-emerald)" : meta.color,
                      background: driver === id ? "var(--accent-emerald)" : meta.tint,
                      borderColor: meta.border,
                    }}
                  >
                    <DriverIcon driverId={artDriverId(id)} size={14} />
                    {meta.label} {found}/{total}
                  </button>
                );
              })}
            </div>
            {driver !== "all" ? (
              <AtlasActiveStrip
                label={DRIVERS[driver].label}
                blurb={atlasGuideItem("force", driver)?.stripBlurb ?? DRIVERS[driver].blurb}
                onLearnMore={() => openGuide("force", driver)}
              />
            ) : null}
            </div>
          </div>
          <RealmMasteryCard atlas={atlas} />
          <Link
            href="/deep-time/shelf"
            className="flex min-h-11 items-center justify-between rounded-xl border border-[var(--border-emerald)] px-3 py-2 text-sm"
          >
            <span>
              Fossil Shelf · extinct species
              <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">Kept apart from the living species count</span>
            </span>
            <span className="text-[var(--accent-emerald)]">Open →</span>
          </Link>
          <div className="topo-card overflow-hidden rounded-[var(--radius-card)]" data-testid="atlas-species-list">
            <div className="flex items-baseline justify-between gap-3 px-4 pb-1 pt-4">
              <h2 className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">
                SPECIES
              </h2>
              <p className="text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
                {discoveredVisible.length} discovered
                {silhouettes.length > 0 ? ` · ${silhouettes.length} hidden` : ""}
              </p>
            </div>
            <div
              data-testid="atlas-species-list-scroll"
              className="atlas-species-list-scroll px-3 pb-[max(1.15rem,env(safe-area-inset-bottom))] pt-3 md:pb-6 md:pt-5"
            >
            {discoveredVisible.length === 0 && silhouettes.length === 0 ? (
              <div className="p-2">
                <p className="font-serif text-xl text-white">No species match these filters.</p>
                <p className="mt-2 text-sm leading-relaxed text-[#c5d2cb]">
                  Try another realm, taxon, Earth force, or search, or clear the filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRealm("All");
                    setTaxon("All");
                    setQuery("");
                    chooseDriver("all");
                  }}
                  className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                {discoveredVisible.length === 0 && (
                  <div className="mb-3 p-2">
                    <p className="font-serif text-xl text-white">No discoveries here yet.</p>
                    <p className="mt-2 text-sm leading-relaxed text-[#c5d2cb]">
                      Play Today&apos;s 5 →
                    </p>
                    <Link
                      href="/play/daily"
                      className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
                    >
                      Play Today&apos;s 5 →
                    </Link>
                  </div>
                )}
                {discoveredVisible.map((species) => (
                  <button
                    key={species.id}
                    type="button"
                    onClick={() => selectSpecies(species)}
                    data-testid={`atlas-species-row-${species.id}`}
                    aria-label={
                      species.media.model3dUrl
                        ? `${species.commonName} ${species.binomial} 3D Preview`
                        : species.media.cutoutUrl
                          ? `${species.commonName} ${species.binomial} field plate`
                          : `${species.commonName} ${species.binomial}`
                    }
                    className="mb-2 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl bg-black/20 p-2 text-left hover:bg-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-brass)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-card)]"
                  >
                    <SpecimenPhoto
                      speciesId={species.id}
                      src={species.media.photoThumbUrl}
                      alt=""
                      variant="thumb"
                      className="h-12 w-12 shrink-0 rounded-lg"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif">{species.commonName}</span>
                      <span
                        data-testid={`atlas-species-meta-${species.id}`}
                        className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1"
                      >
                        <span className="text-xs italic text-[#9aaba3]">{species.binomial}</span>
                        {species.media.model3dUrl ? (
                          <span
                            data-testid={`atlas-3d-badge-${species.id}`}
                            className="inline-flex shrink-0 rounded-full border border-[#e6a84c]/35 bg-[#e6a84c]/12 px-1.5 py-0.5 text-[11px] tracking-[0.04em] text-[#e6a84c]"
                          >
                            3D Preview
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                ))}
                {visibleSilhouettes.map((species) => (
                  <div
                    key={species.id}
                    className="mb-2 flex min-h-11 w-full items-center gap-3 rounded-xl bg-black/10 p-2 text-left"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-black/40 text-lg text-white/30">
                      ?
                    </span>
                    <span>
                      <span className="block font-serif text-[var(--ink-muted)]">Undiscovered</span>
                      <span className="text-xs text-[var(--ink-muted)]">Keep exploring to reveal this range</span>
                    </span>
                  </div>
                ))}
                {hiddenSilhouettes > 0 ? (
                  <button
                    type="button"
                    data-testid="atlas-silhouettes-show-more"
                    onClick={() => setSilhouetteCount((count) => count + 24)}
                    className="mt-1 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full bg-[var(--accent-brass)] px-4 text-sm font-semibold text-[var(--ink-on-brass)]"
                  >
                    Show more hidden species
                  </button>
                ) : null}
              </>
            )}
            </div>
          </div>
        </aside>
      </div>
      ) : null}
      <SpecimenCardModal
        species={binderSpecies}
        history={history}
        lifeEntry={binderSpecies ? (lifeList[binderSpecies.id] ?? null) : null}
        onClose={() => setBinderSpecies(null)}
      />
      <AccessibleDialog
        open={Boolean(selected)}
        onClose={closeSelected}
        labelledBy="atlas-species-title"
        describedBy="atlas-species-desc"
        className="atlas-species-dialog topo-card relative z-10 flex max-h-[min(94dvh,calc(100dvh-0.75rem))] w-full max-w-3xl flex-col overflow-hidden rounded-[var(--radius-card)]"
      >
        {selected && (
          <>
            <AtlasSheetDismiss onDismiss={closeSelected} testId="atlas-species-dismiss">
              <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
                <span className="atlas-guide-handle" data-testid="atlas-species-handle" />
              </div>
              <div
                data-testid="atlas-species-header"
                className="flex shrink-0 items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5"
              >
                <h2 id="atlas-species-title" className="min-w-0 flex-1 font-serif text-[1.45rem] leading-tight sm:text-2xl">
                  {selected.commonName}
                </h2>
                <ModalCloseButton onClick={closeSelected} testId="atlas-species-close" />
              </div>
            </AtlasSheetDismiss>
            <div
              data-testid="atlas-species-sheet"
              tabIndex={0}
              role="region"
              aria-label={`${selected?.commonName ?? "Species"} details`}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.35rem,env(safe-area-inset-bottom))] pt-3"
            >
              <p className="text-sm italic text-[var(--ink-secondary)]">{selected.binomial}</p>
              <p
                id="atlas-species-desc"
                className="mt-0.5 text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]"
              >
                {selected.realm} · {selected.fieldNote.family} · {selected.biomeCue}
              </p>
              {selected && communityChip ? (
                <p
                  data-testid="atlas-community-field-rate"
                  className="mt-2 inline-flex min-h-8 items-center rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-2.5 text-[11px] font-semibold tracking-[0.04em] text-[var(--accent-brass)]"
                >
                  {communityChip}
                </p>
              ) : null}
              {selected.media.model3dUrl || specimenCutoutUrl(selected) ? (
                <div
                  data-testid={selected.media.model3dUrl ? "atlas-species-3d" : "atlas-species-plate"}
                  className="mt-3 overflow-hidden rounded-xl"
                >
                  <div className="relative h-[min(36dvh,18.75rem)] w-full overflow-hidden rounded-xl sm:h-[min(40dvh,22rem)]">
                    {selected.media.model3dUrl && specimenView === "3d" ? (
                      <LazySpecimenViewer3D
                        speciesId={selected.id}
                        modelUrl={selected.media.model3dUrl}
                        photoUrl={selected.media.photoThumbUrl || selected.media.photoUrl}
                        commonName={selected.commonName}
                        enabled
                        inspect
                        hideInspectBadge
                        fill
                        pageScroll
                        onInspect={() => setSpecimenView("photo")}
                        onUnavailable={() => setSpecimenView("photo")}
                      />
                    ) : specimenCutoutUrl(selected) && specimenView !== "photo" ? (
                      <SpecimenCutoutPlate
                        src={specimenCutoutUrl(selected)!}
                        alt={selected.commonName}
                        speciesId={selected.id}
                        className="h-full w-full rounded-xl"
                      />
                    ) : (
                      <SpecimenPhoto
                        speciesId={selected.id}
                        src={selected.media.photoThumbUrl || selected.media.photoUrl}
                        alt={selected.commonName}
                        variant="plate"
                        className="h-full w-full rounded-xl"
                      />
                    )}
                  </div>
                  {specimenTogglePrimary(selected) ? (
                    <SpecimenViewToggle
                      primary={specimenTogglePrimary(selected)!}
                      view={specimenView}
                      onView={setSpecimenView}
                      wide
                      testId="atlas-specimen-view-toggle"
                    />
                  ) : null}
                  <p
                    data-testid="atlas-species-photo-credit"
                    className="mt-2 text-[11px] leading-snug tracking-[0.02em] text-[var(--ink-muted)]"
                  >
                    {specimenPhotoCreditLine(selected)}
                  </p>
                </div>
              ) : (
                <SpecimenPhoto
                  speciesId={selected.id}
                  src={selected.media.photoThumbUrl}
                  alt={selected.commonName}
                  variant="thumb"
                  className="mt-3 h-20 w-20 rounded-xl"
                />
              )}
              <div data-testid="atlas-species-copy" className="mt-4 space-y-2.5">
                <p className="text-sm leading-relaxed text-[var(--ink-primary)]">{selected.whyHere}</p>
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">{selected.fieldNote.fieldCues}</p>
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">{selected.fieldNote.body}</p>
                {selected.provenanceLabel ? (
                  <p className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">{selected.provenanceLabel}</p>
                ) : null}
              </div>
            </div>
          </>
        )}
      </AccessibleDialog>
      <AtlasFieldGuideSheet
        open={guideOpen}
        closing={guideClosing}
        kind={guide?.kind ?? null}
        highlightId={guide?.highlightId ?? null}
        discoveredIds={discoveredIds}
        activeId={activeGuideId}
        onClose={closeGuide}
        onFilter={applyGuideFilter}
      />
      <AtlasJumpPill
        visible={archiveView === "map" && showJumpPill}
        discoveredCount={discoveredVisible.length}
        onJump={jumpToGlobe}
      />
    </AppShell>
  );
}

function AtlasFilterHeading({
  label,
  infoLabel,
  onInfo,
}: {
  label: string;
  infoLabel: string;
  onInfo: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{label}</p>
      <button
        type="button"
        aria-label={infoLabel}
        data-testid={`atlas-info-${label.toLowerCase().replace(/\s+/g, "-")}`}
        onClick={onInfo}
        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-control)] bg-[var(--surface-elevated)] text-base font-semibold text-[var(--accent-brass)] shadow-[inset_0_0_0_1px_rgba(229,179,92,0.18)]"
      >
        <span aria-hidden="true">ⓘ</span>
      </button>
    </div>
  );
}

function AtlasActiveStrip({
  label,
  blurb,
  onLearnMore,
}: {
  label: string;
  blurb: string;
  onLearnMore: () => void;
}) {
  return (
    <div
      data-testid="atlas-active-strip"
      className="mt-2 flex min-h-11 min-w-0 items-center gap-2 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black/20 px-3 py-1"
    >
      <p className="min-w-0 flex-1 truncate text-sm text-[var(--ink-secondary)]">
        <span className="font-medium text-[var(--ink-primary)]">{label}:</span> {blurb}
      </p>
      <button
        type="button"
        onClick={onLearnMore}
        aria-label={`Learn more about ${label}`}
        className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full px-3 text-sm font-medium text-[var(--accent-brass)]"
      >
        Learn more
      </button>
    </div>
  );
}
