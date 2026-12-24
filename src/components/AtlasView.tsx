"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DriverIcon } from "@/components/art/BioTapIcons";
import { artDriverId } from "@/components/art/artIds";
import { EarthForcesLegend } from "@/components/EarthForcesLegend";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { RealmMasteryCard } from "@/components/MasteryDashboard";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { AppShell } from "@/components/AppShell";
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
import { usePlayerStore } from "@/lib/player-store";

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
  const requested = params.get("species");
  const { atlas } = usePlayerStore();
  const [realm, setRealm] = useState<BiogeographicRealm | "All">("All");
  const [taxon, setTaxon] = useState<TaxonGroup | "All">("All");
  const driver = useSyncExternalStore(subscribeAtlasDriver, readAtlasDriver, () => "all" as const);
  const [showRealms, setShowRealms] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const latLines = useSyncExternalStore(subscribeLatLines, readLatLinesPreference, () => false);
  const earthForces = useSyncExternalStore(subscribeEarthForces, readEarthForcesPreference, () => false);
  const [selected, setSelected] = useState<Species | null>(() => {
    if (!requested) return null;
    try {
      return getSpecies(requested);
    } catch {
      return null;
    }
  });

  const chooseDriver = (next: DriverId | "all") => {
    window.sessionStorage.setItem(DRIVER_SESSION_KEY, next);
    window.dispatchEvent(new Event("biotap-atlas-driver"));
  };

  const discoveredIds = useMemo(() => new Set(atlas.map((entry) => entry.speciesId)), [atlas]);
  const realmTaxon = filterCatalog(SPECIES_CATALOG, realm, taxon);
  const discoveredVisible = realmTaxon.filter((species) => {
    if (!discoveredIds.has(species.id)) return false;
    if (driver === "all") return true;
    return driverForSpecies(species).driverId === driver;
  });
  const silhouettes = realmTaxon.filter((species) => !discoveredIds.has(species.id));
  const forcesFocus = driver === "all" ? "all" : (forceCategoryForDriver(driver) ?? "all");

  return (
    <AppShell>
      <div className="grid gap-4 md:grid-cols-[1.4fr_0.8fr] lg:items-start">
        <section className="topo-card relative flex flex-col overflow-hidden rounded-[28px] lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)]">
          <div
            data-testid="atlas-globe-stage"
            className="relative h-[52dvh] min-h-[360px] md:h-[70dvh] lg:min-h-0 lg:flex-1"
          >
            <GlobeCanvas
              className="absolute inset-0 h-full w-full"
              framing="atlas"
              latLines={latLines}
              earthForces={earthForces}
              earthForcesFocus={forcesFocus}
              showRealms={showRealms}
              atlasOverlays={discoveredVisible.map((species) => ({
                id: species.id,
                range: species.range,
                centroid: species.centroid,
              }))}
            />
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
              className={`btn-toggle inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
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
              className={`btn-toggle inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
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
              className="btn-toggle hud-panel inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs text-[var(--ink-primary)]"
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
        <aside className="flex flex-col gap-3">
          <div className="topo-card rounded-[24px] p-4">
            <h1 className="font-serif text-[length:var(--text-2xl)]">Field Atlas</h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {atlas.length} of {SPECIES_CATALOG.length} species discovered
            </p>
            <div className="mt-3" role="group" aria-label="Filter by biogeographic realm">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">REALM</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
              {(["All", ...WWF_REALMS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={realm === item}
                  onClick={() => setRealm(item)}
                  className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)] ${
                    realm === item ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
              </div>
            </div>
            <div className="mt-[14px]" role="group" aria-label="Filter by taxon">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">TAXON</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
              {(["All", ...TAXON_GROUPS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={taxon === item}
                  onClick={() => setTaxon(item)}
                  className={`inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)] ${
                    taxon === item ? "bg-[var(--accent-emerald)] text-[var(--ink-on-emerald)]" : "bg-white/6 text-[var(--ink-secondary)]"
                  }`}
                >
                  {item}
                </button>
              ))}
              </div>
            </div>
            <div className="mt-[14px]" role="group" aria-label="Filter by earth force">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">EARTH FORCES</p>
            <div className="mt-2 flex flex-wrap gap-1.5 pb-1">
              <button
                type="button"
                aria-pressed={driver === "all"}
                onClick={() => chooseDriver("all")}
                className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[length:var(--text-xs)] ${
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
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-[length:var(--text-xs)]"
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
            </div>
          </div>
          <RealmMasteryCard atlas={atlas} />
          <div className="topo-card max-h-[40dvh] overflow-auto rounded-[24px] p-3">
            {discoveredVisible.length === 0 && silhouettes.length === 0 ? (
              <div className="p-2">
                <p className="font-serif text-xl text-white">No species match these filters.</p>
                <p className="mt-2 text-sm leading-relaxed text-[#c5d2cb]">
                  Try another realm, taxon, or Earth force, or clear the filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRealm("All");
                    setTaxon("All");
                    chooseDriver("all");
                  }}
                  className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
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
                      href="/play"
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
                    onClick={() => setSelected(species)}
                    className="mb-2 flex min-h-11 w-full items-center gap-3 rounded-xl bg-black/20 p-2 text-left hover:bg-black/30"
                  >
                    <SpecimenPhoto
                      speciesId={species.id}
                      src={species.media.photoThumbUrl}
                      alt={species.commonName}
                      variant="thumb"
                      className="h-12 w-12 rounded-lg"
                    />
                    <span>
                      <span className="block font-serif">{species.commonName}</span>
                      <span className="text-xs italic text-[#9aaba3]">{species.binomial}</span>
                      {species.media.model3dUrl && (
                        <span className="mt-0.5 inline-flex rounded-full border border-[#e6a84c]/35 px-1.5 text-[11px] tracking-[0.04em] text-[#e6a84c]">
                          3D Preview
                        </span>
                      )}
                    </span>
                  </button>
                ))}
                {silhouettes.map((species) => (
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
              </>
            )}
          </div>
        </aside>
      </div>
      <AccessibleDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        labelledBy="atlas-species-title"
        className="topo-card relative z-10 w-full max-w-3xl rounded-[24px] p-4"
      >
        {selected && (
          <>
            <div className="flex items-start gap-3">
              <SpecimenPhoto
                speciesId={selected.id}
                src={selected.media.photoThumbUrl}
                alt={selected.commonName}
                variant="thumb"
                className="h-20 w-20 shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <h2 id="atlas-species-title" className="font-serif text-2xl">{selected.commonName}</h2>
                <p className="text-sm italic text-[var(--ink-secondary)]">{selected.binomial}</p>
                <p className="text-[length:var(--text-xs)] tracking-[0.08em] text-[var(--accent-emerald)]">
                  {selected.realm} · {selected.fieldNote.family} · {selected.biomeCue}
                </p>
              </div>
              <ModalCloseButton onClick={() => setSelected(null)} testId="atlas-species-close" />
            </div>
            <p className="mt-3 text-sm text-[var(--ink-primary)]">{selected.whyHere}</p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">{selected.fieldNote.fieldCues}</p>
            <p className="mt-2 text-sm text-[var(--ink-secondary)]">{selected.fieldNote.body}</p>
            {selected.provenanceLabel && (
              <p className="mt-2 text-[length:var(--text-xs)] text-[var(--ink-muted)]">{selected.provenanceLabel}</p>
            )}
          </>
        )}
      </AccessibleDialog>
    </AppShell>
  );
}
