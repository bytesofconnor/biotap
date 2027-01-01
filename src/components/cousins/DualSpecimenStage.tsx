"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { CousinsInspect } from "@/components/cousins/CousinsInspect";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { SpecimenTurntable } from "@/components/cousins/SpecimenTurntable";
import type { CousinsSpecimen } from "@/data/cousinsSpecies";

type Props = {
  left: CousinsSpecimen;
  right: CousinsSpecimen;
  revealed: boolean;
  roundIndex: number;
};

const PHOTO_PREF_KEY = "biotap:v1:cousinsPreferPhoto";
const photoPrefListeners = new Set<() => void>();

function subscribePhotoPref(listener: () => void) {
  photoPrefListeners.add(listener);
  return () => photoPrefListeners.delete(listener);
}

function readPhotoPref() {
  return window.localStorage.getItem(PHOTO_PREF_KEY) === "1";
}

export function DualSpecimenStage({ left, right, revealed, roundIndex }: Props) {
  const [spinToken, setSpinToken] = useState(0);
  const preferPhoto = useSyncExternalStore(subscribePhotoPref, readPhotoPref, () => false);
  const [hintGone, setHintGone] = useState(false);
  const [inspect, setInspect] = useState<CousinsSpecimen | null>(null);
  const markHintGone = useCallback(() => setHintGone(true), []);

  const choosePhoto = (next: boolean) => {
    window.localStorage.setItem(PHOTO_PREF_KEY, next ? "1" : "0");
    for (const listener of photoPrefListeners) listener();
  };

  return (
    <section data-testid="cousins-stage" className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-default)] bg-[#0b1410]">
      <div className="absolute right-2 top-2 z-[3] inline-flex rounded-full border border-white/15 bg-black/45 p-0.5">
        <button
          type="button"
          data-testid="cousins-toggle-3d"
          aria-pressed={!preferPhoto}
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs ${
            !preferPhoto ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-primary)]"
          }`}
          onClick={() => choosePhoto(false)}
        >
          3D
        </button>
        <button
          type="button"
          data-testid="cousins-toggle-photo"
          aria-pressed={preferPhoto}
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs ${
            preferPhoto ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-primary)]"
          }`}
          onClick={() => choosePhoto(true)}
        >
          Photo
        </button>
      </div>

      <div className="grid grid-cols-2 overflow-hidden rounded-t-[24px]">
        <SpecimenPane
          species={left}
          revealed={revealed}
          spinToken={spinToken}
          preferPhoto={preferPhoto}
          paused={Boolean(inspect)}
          showHint={roundIndex === 0 && !hintGone}
          side="Left"
          loadDelayMs={0}
          onInteract={markHintGone}
          onInspect={() => setInspect(left)}
        />
        <SpecimenPane
          species={right}
          revealed={revealed}
          spinToken={spinToken}
          preferPhoto={preferPhoto}
          paused={Boolean(inspect)}
          showHint={roundIndex === 0 && !hintGone}
          side="Right"
          loadDelayMs={80}
          onInteract={markHintGone}
          onInspect={() => setInspect(right)}
        />
      </div>

      <div
        data-testid="cousins-spin-strip"
        className="flex items-center justify-center border-t border-white/10 px-3 py-3"
      >
        <button
          type="button"
          data-testid="cousins-spin-both"
          aria-label="Spin both specimens"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 bg-[#122018] px-4 text-xs text-[var(--ink-primary)]"
          onClick={() => {
            setHintGone(true);
            setSpinToken((value) => value + 1);
          }}
        >
          Spin both
        </button>
      </div>

      <CousinsInspect species={inspect} preferPhoto={preferPhoto} revealed={revealed} onClose={() => setInspect(null)} />
    </section>
  );
}

function SpecimenPane({
  species,
  revealed,
  spinToken,
  preferPhoto,
  paused,
  showHint,
  side,
  loadDelayMs,
  onInteract,
  onInspect,
}: {
  species: CousinsSpecimen;
  revealed: boolean;
  spinToken: number;
  preferPhoto: boolean;
  paused: boolean;
  showHint: boolean;
  side: string;
  loadDelayMs: number;
  onInteract: () => void;
  onInspect: () => void;
}) {
  const modelUrl = species.media.model3dUrl;
  return (
    <div className="relative min-w-0 border-white/10 first:border-r">
      <div className="cousins-stage-pane w-full">
        {modelUrl ? (
          <SpecimenTurntable
            speciesId={species.id}
            modelUrl={modelUrl}
            photoUrl={species.media.photoUrl}
            commonName={revealed ? species.commonName : `${side} mystery specimen`}
            spinToken={spinToken}
            preferPhoto={preferPhoto}
            paused={paused}
            showHint={showHint}
            loadDelayMs={loadDelayMs}
            onInteract={onInteract}
            onInspect={onInspect}
          />
        ) : (
          <button type="button" className="h-full w-full cursor-pointer" onClick={onInspect} aria-label={`Inspect ${side} specimen`}>
            <SpecimenPhoto
              speciesId={species.id}
              src={species.media.photoUrl}
              alt={revealed ? species.commonName : `${side} mystery specimen`}
              variant="plate"
              className="h-full w-full"
            />
          </button>
        )}
      </div>
      <div className="min-h-[3.25rem] border-t border-white/10 px-2 py-2.5">
        {revealed ? (
          <>
            <p className="truncate font-serif text-sm text-[var(--ink-primary)]">{species.commonName}</p>
            <p
              data-testid={`cousins-realm-${species.id}`}
              className="mt-1 truncate text-[length:var(--text-2xs)] tracking-[0.08em] text-[var(--accent-brass)]"
            >
              {species.realm}
            </p>
          </>
        ) : (
          <p className="truncate text-center text-[11px] tracking-[0.08em] text-[var(--ink-muted)]">TAP TO INSPECT</p>
        )}
      </div>
    </div>
  );
}
