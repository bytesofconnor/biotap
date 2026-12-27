"use client";

import { useEffect, useRef, useState } from "react";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import {
  abandonLostSpecimenSession,
  acquireSpecimenSession,
  bindSpecimenSessionHandlers,
  disposeSpecimenSession,
  releaseSpecimenSession,
  specimenContextLossCount,
} from "@/components/specimen/specimenSession";
import { detectDeviceTier, readDeviceSignals } from "@/lib/globeQuality";
import { useInspectCopy } from "@/lib/inspectCopy";
import { loadSpecimenModel } from "@/lib/specimenModelCache";

export { disposeSpecimenSession };

type LoadState = "loading" | "ready" | "failed";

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
  /** Fired after retries fail so the parent can switch the toggle to Photo. */
  onUnavailable?: () => void;
  onReady?: () => void;
};

function pixelRatioCap() {
  const tier = detectDeviceTier(readDeviceSignals());
  return tier === "high" ? 2 : 1.5;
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
  onUnavailable,
  onReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onUnavailableRef = useRef(onUnavailable);
  const onReadyRef = useRef(onReady);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [hintVisible, setHintVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sessionSpeciesId, setSessionSpeciesId] = useState(speciesId);
  const [sessionModelUrl, setSessionModelUrl] = useState(modelUrl);
  const inspectCopy = useInspectCopy();

  if (sessionSpeciesId !== speciesId || sessionModelUrl !== modelUrl) {
    setSessionSpeciesId(speciesId);
    setSessionModelUrl(modelUrl);
    setLoadState("loading");
    setAttempt(0);
    setHintVisible(false);
  }

  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
    onReadyRef.current = onReady;
  }, [onReady, onUnavailable]);

  useEffect(() => {
    const canvas = hostRef.current?.querySelector("canvas");
    if (canvas) canvas.style.opacity = loadState === "ready" && enabled ? "1" : "0";
  }, [enabled, loadState]);

  useEffect(() => {
    if (!enabled) return;
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hintSeen = window.localStorage.getItem("biotap.specimen.hintSeen") === "1";

    bindSpecimenSessionHandlers({
      onFirstFrame: () => {
        if (!cancelled) {
          setLoadState("ready");
          onReadyRef.current?.();
        }
      },
      onContextLost: () => {
        if (cancelled) return;
        setLoadState("loading");
        abandonLostSpecimenSession();
        if (specimenContextLossCount() >= 2) {
          setLoadState("failed");
          onUnavailableRef.current?.();
          return;
        }
        setAttempt((value) => value + 1);
      },
      onContextRestored: () => {
        if (!cancelled) setAttempt((value) => value + 1);
      },
      onInteract: () => {
        setHintVisible(false);
        window.localStorage.setItem("biotap.specimen.hintSeen", "1");
      },
    });

    const { viewer } = acquireSpecimenSession({
      host,
      commonName,
      reducedMotion,
      pixelRatioCap: pixelRatioCap(),
      inspect,
      pageScroll,
    });
    setHintVisible(!hideRotateHint && (hideInspectBadge || (!hintSeen && !inspect)));

    const load = async () => {
      setLoadState("loading");
      for (let retry = 0; retry < 2; retry += 1) {
        try {
          const buffer = await loadSpecimenModel(modelUrl);
          if (cancelled) return;
          viewer.clear();
          await viewer.load(buffer, speciesId);
          return;
        } catch {
          if (cancelled) return;
        }
      }
      if (!cancelled) {
        setLoadState("failed");
        onUnavailableRef.current?.();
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
      releaseSpecimenSession(host);
    };
  }, [attempt, commonName, enabled, hideInspectBadge, hideRotateHint, inspect, modelUrl, pageScroll, speciesId]);

  const live = loadState === "ready";

  return (
    <div
      ref={hostRef}
      data-testid="specimen-3d-host"
      data-specimen-live={live ? "true" : "false"}
      data-specimen-load={loadState}
      className={`relative w-full overflow-hidden ${fill ? "h-full min-h-0" : "aspect-[4/3]"}`}
      style={{
        background: live ? "radial-gradient(circle at 50% 32%, #2a3a30 0%, #15241c 72%)" : "transparent",
        touchAction: inspect && !pageScroll ? "none" : "pan-y",
      }}
    >
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt={commonName}
        variant="plate"
        className={`absolute inset-0 transition-opacity duration-200 ${live ? "opacity-0" : "opacity-100"}`}
      />
      {loadState === "loading" ? (
        <div
          data-testid="specimen-3d-loading"
          className="pointer-events-none absolute inset-x-0 bottom-3 z-[2] flex justify-center"
          role="status"
          aria-live="polite"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent-brass)] motion-safe:animate-pulse"
            />
            Loading specimen
          </span>
        </div>
      ) : null}
      {loadState === "failed" ? (
        <div className="absolute inset-x-0 bottom-3 z-[2] flex justify-center">
          <button
            type="button"
            data-testid="specimen-3d-retry"
            className="inline-flex min-h-11 cursor-pointer items-center rounded-full bg-black/55 px-3 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
            onClick={() => {
              setLoadState("loading");
              setAttempt((value) => value + 1);
            }}
          >
            Retry 3D
          </button>
        </div>
      ) : null}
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
          className="absolute bottom-2 right-2 z-[2] cursor-pointer rounded-full bg-black/55 px-2 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]"
        >
          {inspectCopy}
        </button>
      )}
    </div>
  );
}
