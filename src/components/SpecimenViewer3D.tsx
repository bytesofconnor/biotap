"use client";

import { useEffect, useRef, useState } from "react";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { createSpecimenViewer, type SpecimenViewer } from "@/components/specimen/specimenViewer";
import { detectDeviceTier, readDeviceSignals } from "@/lib/globeQuality";
import { useInspectCopy } from "@/lib/inspectCopy";
import { safeModelSrc } from "@/lib/safeUrl";

type Props = {
  speciesId: string;
  modelUrl: string;
  photoUrl: string;
  commonName: string;
  inspect?: boolean;
  enabled: boolean;
  onInspect: () => void;
  hideInspectBadge?: boolean;
  hideRotateHint?: boolean;
  fill?: boolean;
  /** Allow vertical page/sheet scrolling to win over canvas capture. */
  pageScroll?: boolean;
};

let sharedViewer: SpecimenViewer | null = null;
let sharedCanvas: HTMLCanvasElement | null = null;
let contextLosses = 0;
let mounts = 0;

function pixelRatioCap() {
  const tier = detectDeviceTier(readDeviceSignals());
  return tier === "high" ? 2 : 1.5;
}

export function disposeSpecimenSession() {
  sharedViewer?.dispose();
  sharedViewer = null;
  sharedCanvas = null;
}

export function SpecimenViewer3D({
  speciesId,
  modelUrl,
  photoUrl,
  commonName,
  inspect = false,
  enabled,
  onInspect,
  hideInspectBadge = false,
  hideRotateHint = false,
  fill = false,
  pageScroll = false,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [live, setLive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const inspectCopy = useInspectCopy();

  useEffect(() => {
    if (sharedCanvas) sharedCanvas.style.opacity = live && enabled && !failed ? "1" : "0";
  }, [enabled, failed, live]);

  useEffect(() => {
    if (!enabled || failed || contextLosses >= 2) return;
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    mounts += 1;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hintSeen = window.localStorage.getItem("biotap.specimen.hintSeen") === "1";

    if (!sharedCanvas) {
      sharedCanvas = document.createElement("canvas");
      sharedCanvas.setAttribute("data-testid", "specimen-3d-canvas");
      sharedCanvas.setAttribute("role", "img");
      sharedCanvas.setAttribute("aria-label", `3D specimen of ${commonName}. Use left and right arrow keys to rotate.`);
      sharedCanvas.tabIndex = 0;
      sharedCanvas.style.position = "absolute";
      sharedCanvas.style.inset = "0";
      sharedCanvas.style.width = "100%";
      sharedCanvas.style.height = "100%";
      sharedCanvas.style.display = "block";
      sharedCanvas.style.cursor = "grab";
      sharedCanvas.style.opacity = "0";
      sharedCanvas.style.transition = "opacity 200ms ease";
      sharedCanvas.style.touchAction = inspect && !pageScroll ? "none" : "pan-y";
      sharedCanvas.style.zIndex = "1";
    }
    host.appendChild(sharedCanvas);

    if (!sharedViewer) {
      sharedViewer = createSpecimenViewer(sharedCanvas, {
        reducedMotion,
        pixelRatioCap: pixelRatioCap(),
        onFirstFrame: () => {
          if (!cancelled) setLive(true);
        },
        onContextLost: () => {
          contextLosses += 1;
          setLive(false);
          setFailed(true);
        },
        onContextRestored: () => {
          setFailed(false);
        },
        onInteract: () => {
          setHintVisible(false);
          window.localStorage.setItem("biotap.specimen.hintSeen", "1");
        },
      });
    }

    sharedViewer.setMode(inspect ? "inspect" : "card", pageScroll);
    sharedViewer.resize();
    setHintVisible(!hideRotateHint && (hideInspectBadge || (!hintSeen && !inspect)));

    const load = async () => {
      try {
        setLive(false);
        const safeUrl = safeModelSrc(modelUrl);
        if (!safeUrl) throw new Error("model url rejected");
        const response = await fetch(safeUrl);
        if (!response.ok) throw new Error(`model ${response.status}`);
        const buffer = await response.arrayBuffer();
        if (cancelled || !sharedViewer) return;
        sharedViewer.clear();
        await sharedViewer.load(buffer, speciesId);
      } catch {
        if (!cancelled) {
          setFailed(true);
          setLive(false);
        }
      }
    };
    void load();

    const onResize = () => sharedViewer?.resize();
    window.addEventListener("resize", onResize);
    const observer = new ResizeObserver(() => sharedViewer?.resize());
    observer.observe(host);

    return () => {
      cancelled = true;
      mounts = Math.max(0, mounts - 1);
      window.removeEventListener("resize", onResize);
      observer.disconnect();
      sharedViewer?.clear();
      if (sharedCanvas?.parentElement === host) host.removeChild(sharedCanvas);
      if (mounts === 0) disposeSpecimenSession();
    };
  }, [commonName, enabled, failed, hideInspectBadge, hideRotateHint, inspect, modelUrl, pageScroll, speciesId]);

  const showCanvas = enabled && !failed && contextLosses < 2;

  return (
    <div
      ref={hostRef}
      data-testid="specimen-3d-host"
      className={`relative w-full overflow-hidden ${fill ? "h-full min-h-0" : "aspect-[4/3]"}`}
      style={{
        background: "radial-gradient(circle at 50% 32%, #2a3a30 0%, #15241c 72%)",
        touchAction: inspect && !pageScroll ? "none" : "pan-y",
      }}
    >
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt={commonName}
        variant="plate"
        className={`absolute inset-0 transition-opacity duration-200 ${
          live && showCanvas ? "opacity-0" : "opacity-100"
        }`}
      />
      {live && !hideRotateHint ? (
        <span
          className={`pointer-events-none absolute left-1/2 top-2 z-[2] -translate-x-1/2 rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7] transition-opacity duration-500 ${
            hintVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          Drag to rotate 360°
        </span>
      ) : null}
      {!hideInspectBadge && (
        <button
          type="button"
          onClick={onInspect}
          aria-label={`${inspectCopy}: ${commonName} photo`}
          className="absolute bottom-2 right-2 z-[2] rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
        >
          {inspectCopy}
        </button>
      )}
    </div>
  );
}
