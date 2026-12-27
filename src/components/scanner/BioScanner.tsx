"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BIO_SCAN_LOCK_THRESHOLD,
  type BioScanApiSuccess,
  type BioScanCatalogMatch,
  type BioScanEnrichedLookalike,
} from "@/lib/bioScanShared";
import { prepareScanImagesFromFile, prepareScanImagesFromSource, stripDataUrl } from "@/lib/bioScanImage";
import {
  fieldDiscoverySlug,
  readLifeList,
  stampLifeListEntry,
  type LifeListSightingType,
} from "@/lib/lifeList";

type Phase = "idle" | "live" | "preparing" | "scanning" | "result" | "error";

type ChosenCandidate = {
  commonName: string;
  scientificName: string;
  className: string;
  order: string;
  family: string;
  confidence: number;
  catalog: BioScanCatalogMatch | null;
  fieldMarks: string[];
  habitatNote: string;
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function todayIsoLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function candidateFromPrimary(result: BioScanApiSuccess): ChosenCandidate {
  return {
    commonName: result.catalog?.commonName ?? result.primary.commonName,
    scientificName: result.catalog?.scientificName ?? result.primary.scientificName,
    className: result.catalog?.className ?? result.primary.className,
    order: result.catalog?.order ?? result.primary.order,
    family: result.catalog?.family ?? result.primary.family,
    confidence: result.primary.confidence,
    catalog: result.catalog,
    fieldMarks: result.primary.keyFieldMarks,
    habitatNote: result.primary.habitatNote,
  };
}

function candidateFromLookalike(lookalike: BioScanEnrichedLookalike, result: BioScanApiSuccess): ChosenCandidate {
  return {
    commonName: lookalike.catalog?.commonName ?? lookalike.commonName,
    scientificName: lookalike.catalog?.scientificName ?? lookalike.scientificName,
    className: lookalike.catalog?.className ?? result.primary.className,
    order: lookalike.catalog?.order ?? result.primary.order,
    family: lookalike.catalog?.family ?? result.primary.family,
    confidence: lookalike.confidence,
    catalog: lookalike.catalog,
    fieldMarks: [lookalike.distinguishingMark],
    habitatNote: result.primary.habitatNote,
  };
}

export function BioScanner() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rollInputRef = useRef<HTMLInputElement | null>(null);
  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [cameraNote, setCameraNote] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [result, setResult] = useState<BioScanApiSuccess | null>(null);
  const [chosen, setChosen] = useState<ChosenCandidate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sightingType, setSightingType] = useState<LifeListSightingType>("wild");
  const [location, setLocation] = useState("");
  const [note, setNote] = useState("");
  const [stampedSlug, setStampedSlug] = useState<string | null>(null);
  const year = new Date().getFullYear();

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const resetScan = useCallback(() => {
    stopCamera();
    setPhase("idle");
    setPreviewUrl(null);
    setThumbUrl(null);
    setResult(null);
    setChosen(null);
    setError(null);
    setStampedSlug(null);
    setSightingType("wild");
    setLocation("");
    setNote("");
  }, [stopCamera]);

  const runScan = useCallback(async (scanDataUrl: string, mimeType: string, thumbnailDataUrl: string) => {
    setPreviewUrl(scanDataUrl);
    setThumbUrl(thumbnailDataUrl);
    setPhase("scanning");
    setError(null);
    setResult(null);
    setChosen(null);
    setStampedSlug(null);

    const { base64 } = stripDataUrl(scanDataUrl);
    const response = await fetch("/api/bio-scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: base64, mimeType }),
    });
    const payload = (await response.json()) as BioScanApiSuccess | { ok: false; error?: string };
    if (!response.ok || !payload.ok) {
      setPhase("error");
      setError(payload.ok === false && payload.error ? payload.error : "The scanner could not read this photo.");
      return;
    }

    const waitMs = prefersReducedMotion() ? 80 : 980;
    await new Promise((resolve) => window.setTimeout(resolve, waitMs));
    setResult(payload);
    if (payload.isWildlife && payload.lockReady) {
      setChosen(candidateFromPrimary(payload));
    } else if (payload.isWildlife && payload.primary.confidence >= BIO_SCAN_LOCK_THRESHOLD && !payload.catalog) {
      setChosen(candidateFromPrimary(payload));
    }
    setPhase("result");
  }, []);

  const ingestFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      stopCamera();
      setPhase("preparing");
      setCameraNote(null);
      try {
        const prepared = await prepareScanImagesFromFile(file);
        await runScan(prepared.scanDataUrl, prepared.scanMimeType, prepared.thumbnailDataUrl);
      } catch (caught) {
        setPhase("error");
        setError(caught instanceof Error ? caught.message : "Could not prepare that photo.");
      }
    },
    [runScan, stopCamera],
  );

  const startCamera = useCallback(async () => {
    setCameraNote(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      captureInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setPhase("live");
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setCameraNote("Camera permission was denied or unavailable. Use the shutter fallback or Camera Roll.");
      captureInputRef.current?.click();
    }
  }, []);

  const captureLiveFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth < 2) return;
    setPhase("preparing");
    try {
      const prepared = await prepareScanImagesFromSource(video, video.videoWidth, video.videoHeight);
      stopCamera();
      await runScan(prepared.scanDataUrl, prepared.scanMimeType, prepared.thumbnailDataUrl);
    } catch (caught) {
      setPhase("error");
      setError(caught instanceof Error ? caught.message : "Could not capture that frame.");
    }
  }, [runScan, stopCamera]);

  const resultKind = useMemo(() => {
    if (!result) return null;
    if (!result.isWildlife) return "unclear" as const;
    if (result.lockReady) return "lock" as const;
    if (result.primary.confidence >= BIO_SCAN_LOCK_THRESHOLD && !result.catalog) return "discovery" as const;
    return "uncertain" as const;
  }, [result]);

  const stampTarget = chosen;
  const stampSlug = stampTarget
    ? stampTarget.catalog?.slug ?? fieldDiscoverySlug(stampTarget.scientificName, stampTarget.commonName)
    : null;
  const alreadyStamped = stampSlug ? Boolean(readLifeList()[stampSlug] || stampedSlug === stampSlug) : false;

  const stampSighting = () => {
    if (!stampTarget || !stampSlug) return;
    stampLifeListEntry({
      speciesSlug: stampSlug,
      commonName: stampTarget.commonName,
      scientificName: stampTarget.scientificName,
      sightingType,
      sightedDate: todayIsoLocal(),
      location: location.trim() || undefined,
      note: note.trim() || undefined,
      photoDataUrl: thumbUrl ?? undefined,
      isFieldDiscovery: stampTarget.catalog ? undefined : true,
      taxonomy: {
        className: stampTarget.className || undefined,
        order: stampTarget.order || undefined,
        family: stampTarget.family || undefined,
      },
      updatedAt: Date.now(),
    });
    setStampedSlug(stampSlug);
  };

  const statusLabel =
    phase === "live"
      ? "LIVE"
      : phase === "scanning" || phase === "preparing"
        ? "LOCKING"
        : resultKind === "lock"
          ? "IDENTIFIED"
          : resultKind === "uncertain"
            ? "COMPARE"
            : resultKind === "discovery"
              ? "DISCOVERY"
              : "BIO-SCAN";

  const lookalikeChoices = result
    ? [candidateFromPrimary(result), ...result.lookalikes.map((lookalike) => candidateFromLookalike(lookalike, result))].filter(
        (candidate, index, list) =>
          list.findIndex(
            (other) => other.scientificName.toLowerCase() === candidate.scientificName.toLowerCase(),
          ) === index,
      )
    : [];

  return (
    <div className="bio-scan-page" data-testid="bio-scan-page">
      <header className="min-w-0">
        <p className="bio-scan-kicker">FIELD ATLAS · HONEST ID</p>
        <h1 className="mt-1 font-serif text-[length:var(--text-2xl)] leading-tight text-[var(--ink-primary)]">Bio-Scanner</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Point the field camera or choose a hike photo. BioTap names what it can see, shows lookalikes when the marks
          are thin, and never stamps a guess as certainty.
        </p>
      </header>

      <div className="bio-scan-layout">
        <section className="bio-scan-stage" aria-label="Wildlife viewfinder" data-testid="bio-scan-viewfinder">
          <div className="bio-scan-media">
            {phase === "live" ? (
              <video ref={videoRef} playsInline muted autoPlay aria-label="Live field camera" />
            ) : previewUrl ? (
              // Frozen scan frames are local data URLs, so next/image is the wrong tool here.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="Photo being identified" />
            ) : (
              <div className="bio-scan-empty">
                <div>
                  <p className="font-serif text-2xl text-[var(--ink-primary)]">Open the field glass</p>
                  <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                    Live on iPhone, or pull a frame from Camera Roll after the hike.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="bio-scan-reticle" aria-hidden="true">
            <span className="nw" />
            <span className="ne" />
            <span className="sw" />
            <span className="se" />
          </div>
          <div className="bio-scan-ticks" aria-hidden="true">
            <span className="n" />
            <span className="s" />
            <span className="w" />
            <span className="e" />
          </div>

          <div className="bio-scan-hud-top">
            <p className="bio-scan-pill" data-testid="bio-scan-status">
              <i aria-hidden="true" />
              {statusLabel}
            </p>
            <button
              type="button"
              data-testid="bio-scan-camera-roll"
              className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs font-semibold tracking-[0.12em]"
              onClick={() => rollInputRef.current?.click()}
            >
              CAMERA ROLL
            </button>
          </div>

          {(phase === "scanning" || phase === "preparing") && (
            <>
              <div className="bio-scan-laser" data-testid="bio-scan-laser" />
              <div className="bio-scan-lock-readout" aria-live="polite">
                <p className="bio-scan-lock-line">CLASS · ORDER</p>
                <p className="bio-scan-lock-line">FAMILY</p>
                <p className="bio-scan-lock-line">SPECIES · CONFIDENCE</p>
              </div>
            </>
          )}
        </section>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="bio-scan-actions">
            {phase === "live" ? (
              <button
                type="button"
                data-testid="bio-scan-shutter"
                className="btn-primary span-2 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm"
                onClick={() => void captureLiveFrame()}
              >
                Scan this frame
              </button>
            ) : (
              <button
                type="button"
                data-testid="bio-scan-open-camera"
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm"
                onClick={() => void startCamera()}
              >
                Live camera
              </button>
            )}
            <button
              type="button"
              className="btn-ghost inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm"
              onClick={() => rollInputRef.current?.click()}
            >
              Choose photo
            </button>
            {(phase === "result" || phase === "error") && (
              <button
                type="button"
                data-testid="bio-scan-retake"
                className="btn-ghost span-2 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-4 text-sm"
                onClick={resetScan}
              >
                Retake
              </button>
            )}
          </div>

          {cameraNote ? <p className="text-sm text-[var(--ink-secondary)]">{cameraNote}</p> : null}

          {phase === "idle" || phase === "live" ? (
            <section className="bio-scan-panel" data-testid="bio-scan-briefing">
              <p className="bio-scan-kicker">HOW A LOCK WORKS</p>
              <h2 className="mt-1 font-serif text-xl text-[var(--ink-primary)]">Honest field identification</h2>
              <ol className="mt-3 grid gap-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                <li>1. Capture a live frame or choose a hike photo from Camera Roll.</li>
                <li>2. BioTap reads visible marks and returns a confidence score.</li>
                <li>3. Catalog matches at 85% or higher can be stamped to your Life List.</li>
                <li>4. Below 85%, compare lookalikes by one field mark before you choose.</li>
              </ol>
            </section>
          ) : null}

          {phase === "error" ? (
            <section className="bio-scan-panel" data-testid="bio-scan-error" role="alert">
              <h2 className="font-serif text-xl text-[var(--ink-primary)]">Scan paused</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{error}</p>
              <button
                type="button"
                className="btn-ghost mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => rollInputRef.current?.click()}
              >
                Choose another photo
              </button>
            </section>
          ) : null}

          {phase === "result" && resultKind === "unclear" ? (
            <section className="bio-scan-panel" data-testid="bio-scan-result-unclear">
              <h2 className="font-serif text-xl text-[var(--ink-primary)]">No clear wild species detected</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Try getting closer or picking a sharper frame. A side view with the bill, ear, or tail in focus usually
                helps.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                  onClick={resetScan}
                >
                  Retake
                </button>
                <button
                  type="button"
                  className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                  onClick={() => rollInputRef.current?.click()}
                >
                  Choose another photo
                </button>
              </div>
            </section>
          ) : null}

          {phase === "result" && result && resultKind === "uncertain" ? (
            <section className="bio-scan-panel" data-testid="bio-scan-result-uncertain">
              <p className="bio-scan-kicker">HONEST UNCERTAINTY · {result.primary.confidence}%</p>
              <h2 className="mt-1 font-serif text-xl text-[var(--ink-primary)]">Compare the lookalikes</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                The marks are not strong enough for a lock. Use one concrete field mark on each candidate, then choose
                the match you can defend.
              </p>
              <div className="bio-scan-candidates mt-3">
                {lookalikeChoices.slice(0, 3).map((candidate) => (
                  <button
                    key={`${candidate.scientificName}-${candidate.commonName}`}
                    type="button"
                    data-testid="bio-scan-candidate"
                    className={`cursor-pointer rounded-2xl border px-3 py-3 text-left ${
                      chosen?.scientificName === candidate.scientificName
                        ? "border-[var(--border-accent)] bg-[var(--accent-brass-tint)]"
                        : "border-[var(--border-control)] bg-[var(--surface-elevated)]"
                    }`}
                    onClick={() => setChosen(candidate)}
                  >
                    <span className="block font-medium text-[var(--ink-primary)]">{candidate.commonName}</span>
                    <span className="mt-0.5 block text-xs italic text-[var(--ink-secondary)]">{candidate.scientificName}</span>
                    <span className="mt-1 block text-xs text-[var(--ink-muted)]">{candidate.confidence}% likely</span>
                    <span className="mt-2 block text-[length:var(--text-2xs)] font-semibold tracking-[0.12em] text-[var(--accent-brass)]">
                      FIELD MARK
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-[var(--ink-secondary)]">
                      {candidate.fieldMarks[0] ?? "Check silhouette, bill shape, and plumage pattern."}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {phase === "result" && result && (resultKind === "lock" || resultKind === "discovery" || (resultKind === "uncertain" && chosen)) ? (
            <section
              className="bio-scan-panel"
              data-testid={
                resultKind === "discovery" || (chosen && !chosen.catalog)
                  ? "bio-scan-result-discovery"
                  : "bio-scan-result-lock"
              }
            >
              <p className="bio-scan-kicker">
                {chosen?.catalog
                  ? `In BioTap Atlas (#${chosen.catalog.catalogNumber})`
                  : "Field Discovery"}
              </p>
              <h2 className="mt-1 font-serif text-2xl text-[var(--ink-primary)]">{stampTarget?.commonName}</h2>
              <p className="mt-1 text-sm italic text-[var(--ink-secondary)]">{stampTarget?.scientificName}</p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {[stampTarget?.className, stampTarget?.order, stampTarget?.family].filter(Boolean).join(" · ")}
                {stampTarget ? ` · ${stampTarget.confidence}%` : ""}
              </p>
              {chosen?.catalog ? (
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                  {chosen.catalog.conservation} · {chosen.catalog.biome}
                </p>
              ) : (
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                  This animal is real wildlife, and it is not yet in the 150-species BioTap catalog. You can still stamp
                  it as a Field Discovery.
                </p>
              )}
              {stampTarget?.habitatNote ? (
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{stampTarget.habitatNote}</p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Sighting type">
                <button
                  type="button"
                  className={`btn-toggle inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
                    sightingType === "wild" ? "border-[var(--border-accent)] text-[var(--accent-brass)]" : ""
                  }`}
                  aria-pressed={sightingType === "wild"}
                  onClick={() => setSightingType("wild")}
                >
                  Wild
                </button>
                <button
                  type="button"
                  className={`btn-toggle inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-sm ${
                    sightingType === "zoo" ? "border-[var(--border-accent)] text-[var(--accent-brass)]" : ""
                  }`}
                  aria-pressed={sightingType === "zoo"}
                  onClick={() => setSightingType("zoo")}
                >
                  Zoo / Sanctuary
                </button>
              </div>

              <label className="mt-3 block text-xs text-[var(--ink-muted)]">
                Location (optional)
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-primary)]"
                />
              </label>
              <label className="mt-2 block text-xs text-[var(--ink-muted)]">
                Field note (optional)
                <input
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[var(--border-control)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-primary)]"
                />
              </label>

              <button
                type="button"
                data-testid="bio-scan-stamp"
                className="btn-primary mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full px-4 text-sm"
                onClick={stampSighting}
              >
                {alreadyStamped
                  ? "Update Life List stamp"
                  : sightingType === "wild"
                    ? `Stamp WILD · ${year} to Life List`
                    : `Stamp ZOO · ${year} to Life List`}
              </button>
              {stampedSlug ? (
                <p className="mt-2 text-sm text-[var(--accent-emerald)]" data-testid="bio-scan-stamped">
                  Saved to your Life List.{" "}
                  <Link href="/atlas" className="underline decoration-[var(--accent-brass)] underline-offset-2">
                    Open Field Atlas
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>

      <input
        ref={rollInputRef}
        data-testid="bio-scan-roll-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void ingestFile(file);
        }}
      />
      <input
        ref={captureInputRef}
        data-testid="bio-scan-capture-input"
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void ingestFile(file);
        }}
      />
    </div>
  );
}
