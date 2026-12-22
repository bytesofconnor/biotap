"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GlobeCanvas } from "@/components/LazyGlobeCanvas";
import { SpecimenImage } from "@/components/SpecimenImage";
import { TopNav } from "@/components/TopNav";
import { SPECIES_CATALOG, getSpecies } from "@/data";
import { filterCatalog, realmMastery } from "@/domain/atlas";
import type { BiogeographicRealm, Species, TaxonGroup } from "@/domain/types";
import { TAXON_GROUPS, WWF_REALMS } from "@/domain/types";
import { usePlayerStore } from "@/lib/player-store";

export function AtlasView() {
  const params = useSearchParams();
  const requested = params.get("species");
  const { atlas } = usePlayerStore();
  const [realm, setRealm] = useState<BiogeographicRealm | "All">("All");
  const [taxon, setTaxon] = useState<TaxonGroup | "All">("All");
  const [showRealms, setShowRealms] = useState(false);
  const [selected, setSelected] = useState<Species | null>(() => {
    if (!requested) return null;
    try {
      return getSpecies(requested);
    } catch {
      return null;
    }
  });

  const discoveredIds = useMemo(() => new Set(atlas.map((entry) => entry.speciesId)), [atlas]);
  const visible = filterCatalog(SPECIES_CATALOG, realm, taxon).filter((species) =>
    discoveredIds.has(species.id),
  );
  const mastery = realmMastery(SPECIES_CATALOG, atlas);

  return (
    <div className="min-h-[100dvh] overflow-x-hidden">
      <TopNav />
      <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 pb-10 md:grid-cols-[1.4fr_0.8fr] md:px-6 lg:items-start">
        <section className="topo-card relative overflow-hidden rounded-[28px] lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)]">
          <div className="relative h-[52dvh] min-h-[360px] md:h-[70dvh] lg:h-full">
            <GlobeCanvas
              className="absolute inset-0 h-full w-full"
              framing="atlas"
              showRealms={showRealms}
              atlasOverlays={visible.map((species) => ({
                id: species.id,
                range: species.range,
                centroid: species.centroid,
              }))}
            />
            <div className="absolute bottom-3 left-3 z-10 flex max-w-[min(92%,420px)] flex-col gap-2">
              <button
                type="button"
                onClick={() => setShowRealms((value) => !value)}
                className={`inline-flex min-h-11 w-fit items-center rounded-full px-3 py-1.5 text-xs ${
                  showRealms ? "bg-[#4ad691] text-[#082016]" : "hud-panel text-[#eef3ee]"
                }`}
              >
                {showRealms ? "Hide Biogeographic Realms" : "Show Biogeographic Realms"}
              </button>
              {showRealms && (
                <div className="hud-panel flex flex-wrap gap-1 rounded-2xl p-2">
                  {WWF_REALMS.map((realm) => (
                    <span key={realm} className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#eef3ee]">
                      {realm}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
        <aside className="flex flex-col gap-3">
          <div className="topo-card rounded-[24px] p-4">
            <h1 className="font-serif text-3xl">Field Atlas</h1>
            <p className="mt-1 text-sm text-[#b7c6be]">
              {atlas.length} of {SPECIES_CATALOG.length} species discovered
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(["All", ...WWF_REALMS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRealm(item)}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 py-2 text-[11px] ${
                    realm === item ? "bg-[#4ad691] text-[#082016]" : "bg-white/6 text-[#d5e0da]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(["All", ...TAXON_GROUPS] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTaxon(item)}
                  className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 py-2 text-[11px] ${
                    taxon === item ? "bg-[#e6a84c] text-[#1a1408]" : "bg-white/6 text-[#d5e0da]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
          <div className="topo-card rounded-[24px] p-4">
            <p className="text-xs tracking-[0.16em] text-[#9aaba3]">REALM MASTERY</p>
            <div className="mt-2 space-y-2">
              {mastery.map((row) => (
                <div key={row.realm}>
                  <div className="flex justify-between text-xs text-[#d5e0da]">
                    <span>{row.realm}</span>
                    <span className="tabular">
                      {row.discovered}/{row.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8">
                    <div className="h-full bg-[#4ad691]" style={{ width: `${row.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="topo-card max-h-[40dvh] overflow-auto rounded-[24px] p-3">
            {visible.length === 0 ? (
              <div className="p-2">
                <p className="font-serif text-xl text-white">
                  {atlas.length === 0 ? "No specimens pinned yet." : "No species match these filters."}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#c5d2cb]">
                  {atlas.length === 0
                    ? "Each finished round pins a species to this atlas. Read the bare planet, lock a guess, and the first range will appear on the globe."
                    : "Try another realm or taxon, or clear the filters to see every discovery you have already made."}
                </p>
                {atlas.length === 0 && (
                  <Link
                    href="/play"
                    className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
                  >
                    Play Today&apos;s Globe
                  </Link>
                )}
              </div>
            ) : (
              visible.map((species) => (
                <button
                  key={species.id}
                  type="button"
                  onClick={() => setSelected(species)}
                  className="mb-2 flex min-h-11 w-full items-center gap-3 rounded-xl bg-black/20 p-2 text-left hover:bg-black/30"
                >
                  <SpecimenImage
                    src={species.media.photoThumbUrl}
                    alt={species.commonName}
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <span>
                    <span className="block font-serif">{species.commonName}</span>
                    <span className="text-xs italic text-[#9aaba3]">{species.binomial}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>
      </main>
      {selected && (
        <div className="safe-pad-bottom fixed inset-x-0 bottom-0 z-30 mx-auto max-w-3xl p-4">
          <div className="topo-card rounded-[24px] p-4">
            <div className="flex gap-3">
              <SpecimenImage
                src={selected.media.photoThumbUrl}
                alt={selected.commonName}
                className="h-20 w-20 rounded-xl object-cover"
              />
              <div className="flex-1">
                <h2 className="font-serif text-2xl">{selected.commonName}</h2>
                <p className="text-sm italic text-[#c5d2cb]">{selected.binomial}</p>
                <p className="text-xs tracking-[0.14em] text-[#4ad691]">
                  {selected.realm} · {selected.fieldNote.family} · {selected.biomeCue}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm text-[#9aaba3]"
              >
                Close
              </button>
            </div>
            <p className="mt-3 text-sm text-[#eef3ee]">{selected.whyHere}</p>
            <p className="mt-2 text-sm text-[#b7c6be]">{selected.fieldNote.fieldCues}</p>
            <p className="mt-2 text-sm text-[#b7c6be]">{selected.fieldNote.body}</p>
          </div>
        </div>
      )}
    </div>
  );
}
