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
};

function pixelRatioCap() {
  const tier = detectDeviceTier(readDeviceSignals());
  return tier === "high" ? 1.5 : 1.25;
}

export function SpecimenTurntable({ speciesId, modelUrl, photoUrl, commonName, spinToken = 0 }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<SpecimenViewer | null>(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("data-testid", `cousins-3d-canvas-${speciesId}`);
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
    canvas.style.touchAction = "pan-y";
    canvas.style.zIndex = "1";
    host.appendChild(canvas);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let viewer: SpecimenViewer;
    try {
      viewer = createSpecimenViewer(canvas, {
        reducedMotion,
        pixelRatioCap: pixelRatioCap(),
        onFirstFrame: () => {
          if (!cancelled) {
            canvas.style.opacity = "1";
            setLive(true);
          }
        },
        onContextLost: () => {
          setLive(false);
          setFailed(true);
        },
        onContextRestored: () => {
          setFailed(false);
        },
        onInteract: () => undefined,
      });
    } catch {
      if (canvas.parentElement === host) host.removeChild(canvas);
      queueMicrotask(() => {
        if (!cancelled) setFailed(true);
      });
      return;
    }

    viewer.setMode("card", true);
    viewer.resize();
    viewerRef.current = viewer;

    const load = async () => {
      try {
        const response = await fetch(modelUrl);
        if (!response.ok) throw new Error(`model ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (cancelled) return;
        await viewer.load(buffer, speciesId);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLive(false);
        }
      }
    };
    void load();

    const onResize = () => viewer.resize();
    window.addEventListener("resize", onResize);
    const observer = new ResizeObserver(() => viewer.resize());
    observer.observe(host);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      observer.disconnect();
      viewer.dispose();
      viewerRef.current = null;
      if (canvas.parentElement === host) host.removeChild(canvas);
    };
  }, [failed, modelUrl, speciesId]);

  useEffect(() => {
    const canvas = hostRef.current?.querySelector("canvas");
    canvas?.setAttribute("aria-label", `3D specimen of ${commonName}. Drag to rotate.`);
  }, [commonName, live]);

  useEffect(() => {
    if (spinToken > 0) viewerRef.current?.introSwivel();
  }, [spinToken]);

  return (
    <div
      ref={hostRef}
      data-testid={`cousins-turntable-${speciesId}`}
      className="relative h-full min-h-[148px] w-full overflow-hidden"
      style={{
        background: "radial-gradient(circle at 50% 35%, #1a241c 0%, #0c1611 70%)",
        touchAction: "pan-y",
      }}
    >
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt={commonName}
        variant="plate"
        className={`absolute inset-0 transition-opacity duration-200 ${live && !failed ? "opacity-0" : "opacity-100"}`}
      />
      {failed ? (
        <span className="pointer-events-none absolute bottom-2 left-2 z-[2] rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
          Photo view
        </span>
      ) : null}
    </div>
  );
}
