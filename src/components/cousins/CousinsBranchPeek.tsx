"use client";

import Link from "next/link";
import { AccessibleDialog } from "@/components/AccessibleDialog";
import { getCousinsSpecies } from "@/data/cousinsSpecies";

type Props = {
  speciesId: string | null;
  onClose: () => void;
};

export function CousinsBranchPeek({ speciesId, onClose }: Props) {
  const species = speciesId ? getCousinsSpecies(speciesId) : null;
  const titleId = "cousins-branch-peek-title";

  return (
    <AccessibleDialog
      open={Boolean(species)}
      onClose={onClose}
      labelledBy={titleId}
      className="topo-card relative z-[1] w-full max-w-md rounded-[var(--radius-card)] p-4"
    >
      {species ? (
        <div data-testid="cousins-branch-peek">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--accent-brass)]">
                ALSO ON THIS BRANCH
              </p>
              <h2 id={titleId} className="font-serif mt-1 text-2xl leading-tight text-[var(--ink-primary)]">
                {species.commonName}
              </h2>
              <p className="mt-1 text-sm italic text-[var(--ink-secondary)]">{species.binomial}</p>
            </div>
            <button
              type="button"
              data-testid="cousins-branch-peek-close"
              aria-label="Close cousin peek"
              onClick={onClose}
              className="btn-ghost inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-lg"
            >
              ×
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-2xl bg-black/20 px-3 py-2">
              <dt className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">REALM</dt>
              <dd className="mt-0.5 text-[var(--ink-primary)]">{species.realm}</dd>
            </div>
            <div className="rounded-2xl bg-black/20 px-3 py-2">
              <dt className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">BIOME</dt>
              <dd className="mt-0.5 text-[var(--ink-primary)]">{species.fieldNote.biome}</dd>
            </div>
            <div className="col-span-2 rounded-2xl bg-black/20 px-3 py-2">
              <dt className="text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--ink-muted)]">IUCN</dt>
              <dd className="mt-0.5 text-[var(--ink-primary)]">{species.conservation}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm leading-snug text-[var(--ink-secondary)]">{species.fieldHook}</p>
          <Link
            href={`/atlas?species=${species.id}`}
            data-testid={`cousins-branch-atlas-${species.id}`}
            className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
          >
            Open in Field Atlas
          </Link>
        </div>
      ) : null}
    </AccessibleDialog>
  );
}
