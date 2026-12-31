"use client";

import Link from "next/link";
import { PRACTICE_PACKS } from "@/content/practicePacks";

export function PracticeDrillsShelf() {
  return (
    <section id="practice-drills" className="mt-2" aria-labelledby="practice-drills-heading">
      <div className="mb-3 flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-2">
        <h2 id="practice-drills-heading" className="font-serif text-[length:var(--text-lg)]">
          Practice Drills
        </h2>
        <p data-testid="practice-drills-subtitle" className="text-xs text-[var(--ink-muted)]">
          Nine packs · never touch your Daily streak
        </p>
      </div>
      <ul
        data-testid="practice-drills-scroller"
        className="-mx-1 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-1 pt-2 pb-3 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pt-0 md:pb-2"
      >
        {PRACTICE_PACKS.map((pack) => (
          <li
            key={pack.slug}
            data-testid={`practice-drill-card-${pack.slug}`}
            className="flex w-[min(272px,78vw)] shrink-0 snap-start self-stretch md:h-full md:w-auto md:min-w-0"
          >
            <Link
              href={`/play/daily?pack=${pack.slug}`}
              prefetch={false}
              className="card-interactive topo-card flex h-full min-h-[148px] w-full min-w-0 cursor-pointer flex-col rounded-[var(--radius-lg)] p-4"
            >
              <div className="min-w-0">
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                  {pack.eyebrow}
                </p>
                <h3
                  data-testid={`practice-drill-title-${pack.slug}`}
                  className="font-serif mt-1 min-w-0 break-words text-lg leading-tight text-[var(--ink-primary)]"
                >
                  {pack.title}
                </h3>
                <p
                  data-testid={`practice-drill-tagline-${pack.slug}`}
                  className="mt-1 min-w-0 break-words text-sm text-[var(--ink-secondary)]"
                >
                  {pack.tagline}
                </p>
              </div>
              <p className="mt-auto pt-3 text-sm text-[var(--accent-brass)]">Drill →</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
