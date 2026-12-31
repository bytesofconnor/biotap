"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { AppShell } from "@/components/AppShell";
import { PathEmblem } from "@/components/paths/PathEmblems";
import { getPack } from "@/content/practicePacks";
import type { LearningPath } from "@/content/learningPaths";
import { TIER_META } from "@/content/learningPaths";
import {
  getServerPathProgress,
  loadPathProgress,
  subscribePathProgress,
  unitKey,
} from "@/lib/paths/pathProgress";
import { getSpecies } from "@/data";

type Props = {
  path: LearningPath;
};

export function PathDetail({ path }: Props) {
  const progress = useSyncExternalStore(subscribePathProgress, loadPathProgress, getServerPathProgress);
  const pack = getPack(path.relatedPack);
  const tier = TIER_META[path.tier];

  const units = [...path.units, path.check];
  let resumeHref = `/paths/${path.slug}/unit-1`;
  let cta = "Start path";
  for (const unit of units) {
    const row = progress.units[unitKey(path.slug, unit.slug)];
    if (!row || row.status !== "complete") {
      resumeHref = `/paths/${path.slug}/${unit.slug}`;
      cta = row?.status === "in_progress" ? "Resume" : unit.slug === "check" ? "Start Field Check" : "Start";
      break;
    }
    cta = "Review";
    resumeHref = `/paths/${path.slug}/unit-1`;
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-6 overflow-x-hidden" data-testid="path-detail">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-secondary)]">
          <Link href="/paths" className="inline-flex min-h-11 items-center hover:text-[var(--ink-primary)]">
            ‹ Paths
          </Link>
          <span aria-hidden>/</span>
          <Link
            href={`/paths?tier=${path.tier}`}
            className="inline-flex min-h-11 items-center hover:text-[var(--ink-primary)]"
          >
            {tier.title}
          </Link>
        </nav>

        <header className="topo-card rounded-[var(--radius-card)] p-[var(--pad-card)]">
          <div className="flex flex-wrap items-start gap-4">
            <PathEmblem slug={path.slug} className="h-12 w-12 text-[var(--accent-brass)]" />
            <div className="min-w-0 flex-1">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                {path.code} · {tier.title.toUpperCase()}
              </p>
              <h1 className="font-serif mt-1 text-[length:var(--text-2xl)] text-[var(--ink-primary)]">{path.title}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">{path.outcome}</p>
            </div>
          </div>
          <Link
            href={resumeHref}
            data-testid="path-start-cta"
            className="btn-primary mt-5 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-semibold"
          >
            {cta} →
          </Link>
        </header>

        <section aria-labelledby="field-rules-heading">
          <h2 id="field-rules-heading" className="font-serif text-[length:var(--text-lg)]">
            Field rules
          </h2>
          <ul className="mt-3 flex flex-col gap-3">
            {path.units.map((unit) =>
              unit.fieldRules.map((rule) => (
                <li key={`${unit.slug}-${rule.sentence}`} className="topo-card rounded-[var(--radius-lg)] p-4">
                  <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
                    {unit.title.toUpperCase()}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">{rule.sentence}</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {rule.cues.map((cue) => (
                      <li
                        key={cue}
                        className="rounded-full border border-[var(--border-default)] px-3 py-1 text-[length:var(--text-xs)] text-[var(--ink-secondary)]"
                      >
                        {cue}
                      </li>
                    ))}
                  </ul>
                </li>
              )),
            )}
          </ul>
        </section>

        <section aria-labelledby="units-heading">
          <h2 id="units-heading" className="font-serif text-[length:var(--text-lg)]">
            Units & Field Check
          </h2>
          <ol className="mt-3 flex flex-col gap-2">
            {units.map((unit) => {
              const row = progress.units[unitKey(path.slug, unit.slug)];
              const plate = row?.plate;
              return (
                <li key={unit.slug}>
                  <Link
                    href={`/paths/${path.slug}/${unit.slug}`}
                    className="card-interactive topo-card flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius-lg)] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-serif text-base text-[var(--ink-primary)]">{unit.title}</p>
                      <p className="tnum text-[length:var(--text-2xs)] text-[var(--ink-muted)]">
                        {unit.speciesIds.length} species
                        {row?.bestPercent ? ` · Best ${row.bestPercent}%` : ""}
                        {plate ? ` · ${plate}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm text-[var(--accent-brass)]">
                      {row?.status === "complete" ? "Replay →" : "Play →"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-labelledby="species-heading">
          <h2 id="species-heading" className="font-serif text-[length:var(--text-lg)]">
            Species in this path
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            Names stay hidden during play. This list is for review after you finish a unit.
          </p>
          <ul className="mt-3 columns-1 gap-x-6 sm:columns-2">
            {uniqueSpecies(path).map((id) => {
              const species = getSpecies(id);
              return (
                <li key={id} className="mb-2 break-inside-avoid text-sm text-[var(--ink-secondary)]">
                  <span className="text-[var(--ink-primary)]">{species.commonName}</span>
                  <span className="text-[var(--ink-muted)]"> · {species.taxon === "Marine & Plants" ? "Marine life & plants" : species.taxon}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {pack ? (
          <section className="topo-card rounded-[var(--radius-lg)] p-4">
            <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
              RELATED PRACTICE PACK
            </p>
            <h2 className="font-serif mt-1 text-xl">{pack.title}</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">{pack.lesson}</p>
            <Link
              href={`/play/daily?pack=${pack.slug}`}
              className="mt-3 inline-flex min-h-11 items-center text-sm text-[var(--accent-brass)]"
            >
              Open pack →
            </Link>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

function uniqueSpecies(path: LearningPath): string[] {
  const ids: string[] = [];
  for (const unit of path.units) {
    for (const id of unit.speciesIds) if (!ids.includes(id)) ids.push(id);
  }
  for (const id of path.check.speciesIds) if (!ids.includes(id)) ids.push(id);
  return ids;
}
