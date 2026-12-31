"use client";

import { useEffect, useRef, useState } from "react";
import { LazySpecimenViewer3D } from "@/components/LazySpecimenViewer3D";
import type { Species } from "@/domain/types";
import { useInspectCopy } from "@/lib/inspectCopy";
import { safeImageSrc } from "@/lib/safeUrl";
import {
  defaultTransectView,
  transectCutoutUrl,
  transectTogglePrimary,
  type TransectSpecimenView,
} from "@/lib/transectMedia";
import styles from "@/components/transect/transect.module.css";

type Props = {
  species: Species;
  habitatClue: string;
};

function FieldPlateImage({
  src,
  alt,
  speciesId,
  cutout,
}: {
  src: string;
  alt: string;
  speciesId: string;
  cutout: boolean;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const safeSrc = safeImageSrc(src);
  const imgSrc = safeSrc && retry > 0 ? `${safeSrc}${safeSrc.includes("?") ? "&" : "?"}retry=${retry}` : safeSrc;

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [imgSrc]);

  if (failed || !imgSrc) {
    return (
      <div
        className="flex h-full w-full items-center justify-center bg-[#0b1210] px-3 text-center text-sm text-[var(--ink-secondary)]"
        role="img"
        aria-label={alt}
      >
        Photo unavailable
      </div>
    );
  }

  return (
    // External Wikimedia photos and future same-origin cutouts; fallback covers load failures.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      src={imgSrc}
      alt={alt}
      className={`${styles.plateImage} ${cutout ? styles.cutoutImage : ""}`}
      style={{ opacity: loaded ? 1 : 0 }}
      data-photo-fit="contain"
      data-photo-species={speciesId}
      data-testid={cutout ? "transect-cutout-plate" : "transect-photo-plate"}
      onLoad={() => setLoaded(true)}
      onError={() => {
        setLoaded(false);
        if (retry < 1) {
          setRetry(1);
          return;
        }
        setFailed(true);
      }}
      loading="eager"
      referrerPolicy="no-referrer"
    />
  );
}

export function TransectSpecimenCard({ species, habitatClue }: Props) {
  const modelUrl = species.media.model3dUrl;
  const cutoutUrl = transectCutoutUrl(species);
  const togglePrimary = transectTogglePrimary(species);
  const inspectCopy = useInspectCopy();
  const [inspecting, setInspecting] = useState(false);
  const [view, setView] = useState<TransectSpecimenView>(() => defaultTransectView(species));
  const [viewSpeciesId, setViewSpeciesId] = useState(species.id);
  const [modelReady, setModelReady] = useState(false);
  if (viewSpeciesId !== species.id) {
    setViewSpeciesId(species.id);
    setInspecting(false);
    setView(defaultTransectView(species));
    setModelReady(false);
  }

  const show3d = view === "3d" && Boolean(modelUrl);
  const showPlate = view === "plate" && Boolean(cutoutUrl);
  const photoSrc = species.media.photoUrl;

  return (
    <article
      className={`${styles.card} topo-card flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[var(--radius-card)] p-2`}
      data-testid="transect-species-card"
      data-specimen-view={view}
    >
      <div
        className={`${styles.plateStage} relative min-h-0 flex-1 overflow-hidden rounded-[var(--radius-lg)]`}
        data-testid="transect-specimen-stage"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background: "radial-gradient(circle at 50% 28%, rgba(242, 214, 150, 0.22) 0%, rgba(12, 22, 18, 0) 58%)",
          }}
        />
        {show3d && !modelReady ? (
          <div
            data-testid="transect-3d-loading"
            className="pointer-events-none absolute inset-x-0 bottom-3 z-[4] flex justify-center"
            role="status"
            aria-live="polite"
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent-brass)] motion-safe:animate-pulse" />
              Loading specimen
            </span>
          </div>
        ) : null}
        {show3d && !modelReady ? (
          <div className="absolute inset-0">
            <FieldPlateImage
              key={`${species.id}-loading-photo`}
              src={photoSrc}
              alt={species.commonName}
              speciesId={species.id}
              cutout={false}
            />
          </div>
        ) : null}
        {show3d && modelUrl ? (
          <LazySpecimenViewer3D
            speciesId={species.id}
            modelUrl={modelUrl}
            photoUrl={photoSrc}
            commonName={species.commonName}
            enabled
            inspect={inspecting}
            onInspect={() => setInspecting(true)}
            hideInspectBadge
            fill
            pageScroll={!inspecting}
            onUnavailable={() => setView("photo")}
            onReady={() => setModelReady(true)}
          />
        ) : (
          <button
            type="button"
            className="relative block h-full w-full cursor-pointer"
            aria-label={`${inspectCopy}: ${species.commonName} ${showPlate ? "field plate" : "photo"}`}
            onClick={() => setInspecting((value) => !value)}
          >
            <FieldPlateImage
              key={`${species.id}-${showPlate ? "plate" : "photo"}`}
              src={showPlate && cutoutUrl ? cutoutUrl : photoSrc}
              alt={species.commonName}
              speciesId={species.id}
              cutout={showPlate}
            />
          </button>
        )}
      </div>

      <div className="mt-2 min-w-0 shrink-0 px-1">
        <h2
          className="font-serif text-lg leading-tight text-[var(--ink-primary)] md:text-xl"
          data-testid="transect-species-name"
          style={{ overflowWrap: "anywhere" }}
        >
          {species.commonName}
        </h2>
        <p className="mt-1 text-sm leading-snug text-[var(--ink-secondary)]" data-testid="transect-clue">
          {habitatClue}
        </p>
        {inspecting ? (
          <button
            type="button"
            data-testid="transect-inspect-close"
            aria-label={`Done inspecting ${species.commonName}`}
            className="mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 px-3 text-sm text-[var(--ink-primary)]"
            onClick={() => setInspecting(false)}
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            data-testid="transect-inspect"
            aria-label={`${inspectCopy}: ${species.commonName}`}
            className="mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 px-3 text-[length:var(--text-2xs)] tracking-[0.06em] text-[var(--ink-primary)]"
            onClick={() => setInspecting(true)}
          >
            {inspectCopy}
          </button>
        )}
        <p
          data-testid="transect-photo-credit"
          className="mt-2 text-[11px] leading-snug tracking-[0.02em] text-[var(--ink-muted)]"
        >
          {species.media.photoCredit}
        </p>
        {togglePrimary ? (
          <div
            className="mt-2 grid w-full grid-cols-2 rounded-full border border-white/10 bg-white/5 p-0.5"
            data-testid="transect-view-toggle"
            role="group"
            aria-label="Specimen view"
          >
            <button
              type="button"
              data-testid={togglePrimary === "3d" ? "transect-toggle-3d" : "transect-toggle-plate"}
              aria-pressed={view === togglePrimary}
              aria-label={togglePrimary === "3d" ? "Show 3D specimen" : "Show cutout field plate"}
              className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-2 text-sm ${
                view === togglePrimary ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
              }`}
              onClick={() => {
                setView(togglePrimary);
                setModelReady(false);
              }}
            >
              {togglePrimary === "3d" ? "3D" : "Plate"}
            </button>
            <button
              type="button"
              data-testid="transect-toggle-photo"
              aria-pressed={view === "photo"}
              aria-label="Show habitat photo"
              className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-2 text-sm ${
                view === "photo" ? "bg-[var(--accent-brass)] text-[var(--ink-on-brass)]" : "text-[var(--ink-secondary)]"
              }`}
              onClick={() => setView("photo")}
            >
              Photo
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
