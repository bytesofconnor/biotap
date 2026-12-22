"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PRACTICE_PACKS, type PracticePack } from "@/content/practicePacks";
import { SPECIES_CATALOG } from "@/data";
import { todayIso } from "@/domain/daily";
import { packIsPlayable } from "@/lib/packs/selectPackRounds";
import { getServerPackStats, loadPackStats, subscribePackStats } from "@/lib/packs/packStats";

function PackIcon({ pack }: { pack: PracticePack }) {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6a84c]/35 text-[#e6a84c]">
      {pack.icon === "song"
        ? "♪"
        : pack.icon === "peak"
          ? "▲"
          : pack.icon === "dune"
            ? "◡"
            : pack.icon === "line"
              ? "∥"
              : pack.icon === "canopy"
                ? "♣"
                : pack.icon === "forces"
                  ? "≈"
                  : pack.icon === "flyway"
                    ? "↝"
                    : pack.icon === "relic"
                      ? "◈"
                      : "◉"}
    </span>
  );
}

export function PracticePacksSection() {
  const stats = useSyncExternalStore(subscribePackStats, loadPackStats, getServerPackStats);
  const scroller = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const today = todayIso();

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const cards = [...root.querySelectorAll("[data-pack-card]")];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const index = cards.indexOf(visible?.target as Element);
        if (index >= 0) setActive(index);
      },
      { root, threshold: 0.6 },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="practice-packs" className="mt-1">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-serif text-[length:var(--text-lg)]">Practice Packs</h2>
        <p className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">9 packs · practice never affects your streak</p>
      </div>
      <div
        ref={scroller}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3"
        style={{ scrollPaddingLeft: 16, touchAction: "pan-x pan-y" }}
      >
        {PRACTICE_PACKS.map((pack, index) => {
          const playable = packIsPlayable(pack, SPECIES_CATALOG);
          const stat = stats?.[pack.slug];
          const doneToday = Boolean(stat?.completedDates.includes(today));
          const card = (
            <article
              data-pack-card
              className={`${playable ? "card-interactive" : "card-locked"} topo-card min-h-[148px] w-[240px] shrink-0 snap-start rounded-[18px] p-4 md:w-auto ${
                playable ? "" : "opacity-50"
              }`}
            >
              <div className="flex items-start justify-between">
                <PackIcon pack={pack} />
                <span className="tnum text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="font-serif mt-3 text-[22px] leading-tight text-white">{pack.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-[var(--ink-secondary)]">{pack.tagline}</p>
              <p className="mt-3 text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
                {playable ? (stat?.plays ? `Best ${stat.best}` : "Not played yet") : "More species coming soon"}
                {doneToday ? " · ✓ Today" : ""}
              </p>
            </article>
          );
          return playable ? (
            <Link key={pack.slug} href={`/play?pack=${pack.slug}`} className="block">
              {card}
            </Link>
          ) : (
            <div key={pack.slug}>{card}</div>
          );
        })}
      </div>
      <div className="mt-3 flex justify-center gap-1.5 md:hidden">
        {PRACTICE_PACKS.map((pack, index) => (
          <span
            key={pack.slug}
            className={`h-1.5 w-1.5 rounded-full ${index === active ? "bg-[#e6a84c]" : "bg-white/20"}`}
          />
        ))}
      </div>
    </section>
  );
}
