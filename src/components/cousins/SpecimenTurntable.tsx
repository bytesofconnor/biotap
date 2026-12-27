"use client";

import { useEffect, useRef, useState } from "react";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { createSpecimenViewer, type SpecimenViewer } from "@/components/specimen/specimenViewer";
import { detectDeviceTier, readDeviceSignals } from "@/lib/globeQuality";

type Props = {
  speciesId: string;
  modelUrl: string;
  photoUrl: string;
  commonName: string;
  spinToken?: number;
  preferPhoto?: boolean;
  paused?: boolean;
  inspect?: boolean;
  showHint?: boolean;
  loadDelayMs?: number;
  onInteract?: () => void;
  onInspect?: () => void;
};

function pixelRatioCap() {
  const tier = detectDeviceTier(readDeviceSignals());
  return tier === "high" ? 1.5 : 1.25;
}

export function SpecimenTurntable({
  speciesId,
  modelUrl,
  photoUrl,
  commonName,
  spinToken = 0,
  preferPhoto = false,
  paused = false,
  inspect = false,
  showHint = false,
  loadDelayMs = 0,
  onInteract,
  onInspect,
}: Props) {
  const photoOnlyMode = preferPhoto || paused;
  const viewKey = `${speciesId}:${photoOnlyMode ? "photo" : "webgl"}`;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<SpecimenViewer | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const onInteractRef = useRef(onInteract);
  const onInspectRef = useRef(onInspect);
  const [liveKey, setLiveKey] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [interactedId, setInteractedId] = useState<string | null>(null);

  useEffect(() => {
    onInteractRef.current = onInteract;
    onInspectRef.current = onInspect;
  }, [onInteract, onInspect]);

  useEffect(() => {
    if (failed || photoOnlyMode) return;
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "3D specimen. Drag to rotate.");
    canvas.tabIndex = 0;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.cursor = "grab";
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity 200ms ease";
    canvas.style.touchAction = inspect ? "none" : "pan-y";
    canvas.style.zIndex = "1";
    host.appendChild(canvas);
    canvasRef.current = canvas;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let viewer: SpecimenViewer;
    try {
      viewer = createSpecimenViewer(canvas, {
        reducedMotion,
        pixelRatioCap: pixelRatioCap(),
        onFirstFrame: () => {
          if (!cancelled) canvas.style.opacity = "1";
        },
        onContextLost: () => {
          setLiveKey(null);
          setFailed(true);
        },
        onContextRestored: () => {
          setFailed(false);
        },
        onInteract: () => {
          setInteractedId(canvas.dataset.speciesId ?? null);
          onInteractRef.current?.();
        },
      });
    } catch {
      if (canvas.parentElement === host) host.removeChild(canvas);
      queueMicrotask(() => {
        if (!cancelled) setFailed(true);
      });
      return;
    }

    viewer.setMode(inspect ? "inspect" : "card", true);
    viewer.resize();
    viewerRef.current = viewer;

    const onResize = () => viewer.resize();
    window.addEventListener("resize", onResize);
    const observer = new ResizeObserver(() => viewer.resize());
    observer.observe(host);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      observer.disconnect();
      viewer.clear();
      viewer.dispose();
      viewerRef.current = null;
      canvasRef.current = null;
      if (canvas.parentElement === host) host.removeChild(canvas);
      setLiveKey(null);
    };
  }, [failed, inspect, photoOnlyMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const viewer = viewerRef.current;
    if (!canvas || !viewer || failed || photoOnlyMode) return;
    let cancelled = false;
    canvas.dataset.speciesId = speciesId;
    canvas.setAttribute("data-testid", `cousins-3d-canvas-${speciesId}`);
    canvas.style.opacity = "0";
    viewer.clear();

    const load = async () => {
      try {
        if (loadDelayMs > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, loadDelayMs));
        }
        if (cancelled) return;
        const response = await fetch(modelUrl);
        if (!response.ok) throw new Error(`model ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (cancelled) return;
        await viewer.load(buffer, speciesId);
        if (!cancelled) setLiveKey(viewKey);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLiveKey(null);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [failed, loadDelayMs, modelUrl, photoOnlyMode, speciesId, viewKey]);

  useEffect(() => {
    const canvas = hostRef.current?.querySelector("canvas");
    canvas?.setAttribute("aria-label", `3D specimen of ${commonName}. Drag to rotate.`);
  }, [commonName, liveKey]);

  useEffect(() => {
    if (spinToken > 0) viewerRef.current?.introSwivel();
  }, [spinToken]);

  const photoOnly = photoOnlyMode || failed;
  const live = liveKey === viewKey;
  const interacted = interactedId === speciesId;

  return (
    <div
      ref={hostRef}
      data-testid={`cousins-turntable-${speciesId}`}
      className="cousins-spotlight relative h-full min-h-[148px] w-full overflow-hidden"
      style={{ touchAction: inspect ? "none" : "pan-y" }}
      onPointerDown={(event) => {
        pointer.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={(event) => {
        const start = pointer.current;
        pointer.current = null;
        if (!start || !onInspectRef.current) return;
        const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
        if (moved < 12) onInspectRef.current();
      }}
    >
      {!photoOnly && !live ? (
        <div
          data-testid={`cousins-skeleton-${speciesId}`}
          className="absolute inset-0 z-[2] animate-pulse bg-[linear-gradient(110deg,rgba(255,255,255,0.04),rgba(255,255,255,0.12),rgba(255,255,255,0.04))]"
          aria-hidden="true"
        />
      ) : null}
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt={commonName}
        variant="plate"
        className={`absolute inset-0 transition-opacity duration-200 ${!photoOnly && live ? "opacity-0" : "opacity-100"}`}
      />
      {showHint && !photoOnly && live && !interacted && spinToken === 0 ? (
        <span
          data-testid="cousins-swivel-hint"
          className="cousins-swivel-hint pointer-events-none absolute bottom-2 left-1/2 z-[2] -translate-x-1/2 rounded-full bg-black/60 px-2 py-1 text-[11px] tracking-[0.06em] text-[#f3ead7]"
        >
          Drag to rotate
        </span>
      ) : null}
      {failed ? (
        <button
          type="button"
          data-testid={`cousins-3d-retry-${speciesId}`}
          aria-label="Retry 3D specimen"
          className="absolute bottom-2 left-2 z-[2] inline-flex min-h-11 cursor-pointer items-center rounded-full bg-black/55 px-3 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
          onClick={(event) => {
            event.stopPropagation();
            setFailed(false);
          }}
        >
          Photo view · Retry 3D
        </button>
      ) : null}
    </div>
  );
}
