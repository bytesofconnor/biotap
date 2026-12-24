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
      <ul className="flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-3 md:overflow-visible">
        {PRACTICE_PACKS.map((pack) => (
          <li key={pack.slug} className="flex min-w-[220px] shrink-0 snap-start self-stretch md:h-full md:min-w-0">
            <Link
              href={`/play?pack=${pack.slug}`}
              prefetch={false}
              className="card-interactive topo-card flex h-full min-h-[148px] w-full flex-col rounded-[18px] p-4"
            >
              <div>
                <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                  {pack.eyebrow}
                </p>
                <h3 className="font-serif mt-1 text-lg leading-tight text-[var(--ink-primary)]">{pack.title}</h3>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-[var(--ink-secondary)]">{pack.tagline}</p>
              </div>
              <p className="mt-auto pt-3 text-sm text-[var(--accent-brass)]">Drill →</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
