"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PracticePackIcon } from "@/components/art/BioTapIcons";
import { PRACTICE_PACKS, type PracticePack } from "@/content/practicePacks";
import { SPECIES_CATALOG } from "@/data";
import { todayIso } from "@/domain/daily";
import { packIsPlayable } from "@/lib/packs/selectPackRounds";
import { getServerPackStats, loadPackStats, subscribePackStats } from "@/lib/packs/packStats";

function PackIcon({ pack }: { pack: PracticePack }) {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6a84c]/35 text-[#e6a84c]">
      <PracticePackIcon packId={pack.slug} size={28} title={pack.title} />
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
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-serif text-[length:var(--text-lg)]">Practice Packs</h2>
        <p className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">9 packs · practice never affects your streak</p>
      </div>
      <div
        ref={scroller}
        data-testid="practice-packs-scroller"
        className="-mx-1 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-1 pt-2 pb-3 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pt-0 md:pb-2 lg:grid-cols-3"
        style={{ scrollPaddingLeft: 16, touchAction: "pan-x pan-y" }}
      >
        {PRACTICE_PACKS.map((pack, index) => {
          const playable = packIsPlayable(pack, SPECIES_CATALOG);
          const stat = stats?.[pack.slug];
          const doneToday = Boolean(stat?.completedDates.includes(today));
          const card = (
            <article
              data-pack-card
              data-testid={`practice-pack-card-${pack.slug}`}
              className={`${playable ? "card-interactive" : "card-locked"} topo-card ds-card flex h-full min-h-[132px] w-full min-w-0 flex-col ${
                playable ? "" : "opacity-50"
              }`}
            >
              <div className="flex items-start justify-between">
                <PackIcon pack={pack} />
                <span className="tnum text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--ink-muted)]">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3
                data-testid={`practice-pack-title-${pack.slug}`}
                className="font-serif mt-2 min-w-0 break-words text-[length:var(--text-lg)] leading-tight text-[var(--ink-primary)]"
              >
                {pack.title}
              </h3>
              <p
                data-testid={`practice-pack-tagline-${pack.slug}`}
                className="mt-1 min-w-0 break-words text-sm text-[var(--ink-secondary)]"
              >
                {pack.tagline}
              </p>
              <p className="mt-auto pt-3 text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
                {playable ? (stat?.plays ? `Best ${stat.best}` : "Not played yet") : "More species coming soon"}
                {doneToday ? " · ✓ Today" : ""}
              </p>
            </article>
          );
          return playable ? (
            <Link
              key={pack.slug}
              href={`/play/daily?pack=${pack.slug}`}
              className="flex w-[min(260px,78vw)] shrink-0 cursor-pointer snap-start self-stretch md:h-full md:w-auto md:min-w-0"
            >
              {card}
            </Link>
          ) : (
            <div
              key={pack.slug}
              className="flex w-[min(260px,78vw)] shrink-0 snap-start self-stretch md:h-full md:w-auto md:min-w-0"
            >
              {card}
            </div>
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
