"use client";

import { useState } from "react";
import { SpecimenTurntable } from "@/components/cousins/SpecimenTurntable";
import type { Species } from "@/domain/types";

type Props = {
  left: Species;
  right: Species;
  revealed: boolean;
};

export function DualSpecimenStage({ left, right, revealed }: Props) {
  const [spinToken, setSpinToken] = useState(0);

  return (
    <section data-testid="cousins-stage" className="overflow-hidden rounded-[24px] border border-[var(--border-default)] bg-[#0b1410]">
      <div className="grid grid-cols-2">
        <SpecimenPane species={left} revealed={revealed} spinToken={spinToken} side="Left" />
        <SpecimenPane species={right} revealed={revealed} spinToken={spinToken} side="Right" />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-2">
        <p className="min-w-0 text-[11px] leading-snug text-[var(--ink-muted)]">Look closely, then make your field call</p>
        <button
          type="button"
          data-testid="cousins-spin-both"
          aria-label="Spin both specimens"
          className="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border border-white/15 px-3 text-xs text-[var(--ink-primary)]"
          onClick={() => setSpinToken((value) => value + 1)}
        >
          Spin both
        </button>
      </div>
    </section>
  );
}

function SpecimenPane({
  species,
  revealed,
  spinToken,
  side,
}: {
  species: Species;
  revealed: boolean;
  spinToken: number;
  side: string;
}) {
  const modelUrl = species.media.model3dUrl;
  return (
    <div className="relative min-w-0 border-white/10 first:border-r">
      <div className="h-[min(34vh,220px)] w-full md:h-[min(42vh,340px)]">
        {modelUrl ? (
          <SpecimenTurntable
            speciesId={species.id}
            modelUrl={modelUrl}
            photoUrl={species.media.photoUrl}
            commonName={revealed ? species.commonName : `${side} mystery specimen`}
            spinToken={spinToken}
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-[var(--ink-muted)]">Specimen unavailable</div>
        )}
      </div>
      <div className="border-t border-white/10 px-2 py-2">
        {revealed ? (
          <>
            <p className="truncate font-serif text-sm text-[var(--ink-primary)]">{species.commonName}</p>
            <p
              data-testid={`cousins-realm-${species.id}`}
              className="mt-1 inline-flex max-w-full truncate rounded-full border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-2 py-0.5 text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--accent-brass)]"
            >
              {species.realm}
            </p>
          </>
        ) : (
          <p className="text-[11px] tracking-[0.08em] text-[var(--ink-muted)]">{side.toUpperCase()} SPECIMEN</p>
        )}
      </div>
    </div>
  );
}
