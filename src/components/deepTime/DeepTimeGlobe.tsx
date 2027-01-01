"use client";

import { useEffect, useRef } from "react";
import { Map as MapLibreMap, Marker, setWorkerUrl, type MapMouseEvent, type RasterTileSource } from "maplibre-gl";
import { GLOBE_SKY } from "@/lib/globe-style";
import { interpolatePath, paleoPoint, type DeepTimeSite, type DeepTimeSlice } from "@/domain/deepTime";
import type { LngLat } from "@/domain/types";

if (typeof window !== "undefined") {
  setWorkerUrl("/maplibre-gl-worker.mjs");
}

type Props = {
  slice: DeepTimeSlice;
  sites?: DeepTimeSite[];
  pin?: LngLat | null;
  drift?: number;
  showFossils?: boolean;
  interactive?: boolean;
  onPick?: (point: LngLat) => void;
  focus?: LngLat | null;
  showZoom?: boolean;
  zoom?: number;
  label: string;
};

function tileUrl(slice: DeepTimeSlice): string {
  return `/deep-time/tiles/${slice}/{z}/{x}/{y}.webp`;
}

function sliceAttribution(slice: DeepTimeSlice): string {
  if (slice === "ice") return "Natural Earth; Batchelor et al. 2019 ice";
  if (slice === "now") return "Natural Earth";
  return "Cao et al. 2017, EarthByte";
}

function markerEl(kind: "pin" | "fossil"): HTMLDivElement {
  const el = document.createElement("div");
  el.className = kind === "pin" ? "deep-time-pin" : "deep-time-fossil";
  el.setAttribute("aria-hidden", "true");
  return el;
}

export function DeepTimeGlobe({
  slice,
  sites = [],
  pin = null,
  drift = 0,
  showFossils = false,
  interactive = true,
  onPick,
  focus = null,
  showZoom = false,
  zoom,
  label,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinMarker = useRef<Marker | null>(null);
  const fossilMarkers = useRef<Marker[]>([]);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    const map = new MapLibreMap({
      container,
      style: {
        version: 8,
        projection: { type: "globe" },
        sources: {
          paleo: {
            type: "raster",
            tiles: [tileUrl(slice)],
            tileSize: 256,
            minzoom: 0,
            maxzoom: 4,
            attribution: sliceAttribution(slice),
          },
        },
        layers: [
          { id: "background", type: "background", paint: { "background-color": "#00000f" } },
          { id: "paleo", type: "raster", source: "paleo", paint: { "raster-fade-duration": 0 } },
        ],
        sky: GLOBE_SKY,
      },
      center: [10, 18],
      zoom: zoom ?? (container.clientWidth > 700 ? 1.55 : 1.15),
      minZoom: 0.6,
      maxZoom: 4.2,
      attributionControl: false,
      canvasContextAttributes: { alpha: true },
      dragRotate: interactive,
      pitchWithRotate: false,
      touchPitch: false,
      maxPitch: 0,
      renderWorldCopies: false,
      fadeDuration: 0,
    });
    mapRef.current = map;
    map.on("load", () => {
      map.setProjection({ type: "globe" });
      map.setSky(GLOBE_SKY);
      map.resize();
      if (zoom == null) {
        if (container.clientHeight < 300) map.setZoom(1.02);
        else if (container.clientWidth > 560 && container.clientHeight > 480) map.setZoom(1.85);
      }
    });
    const handleClick = (event: MapMouseEvent) => {
      if (!interactive) return;
      onPickRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    };
    map.on("click", handleClick);
    const resize = new ResizeObserver(() => map.resize());
    resize.observe(container);
    return () => {
      resize.disconnect();
      map.off("click", handleClick);
      pinMarker.current?.remove();
      fossilMarkers.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
    };
    // Map is created once; slice swaps happen in the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const source = map.getSource("paleo") as RasterTileSource | undefined;
      source?.setTiles([tileUrl(slice)]);
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [slice]);

  const focusKey = focus ? `${focus.lng.toFixed(3)},${focus.lat.toFixed(3)}` : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const apply = () => {
      map.easeTo({ center: [focus.lng, focus.lat], duration: 600 });
    };
    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
    // focusKey captures the coordinates; the object identity changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pin) {
      if (!pinMarker.current) pinMarker.current = new Marker({ element: markerEl("pin") }).setLngLat([pin.lng, pin.lat]).addTo(map);
      else pinMarker.current.setLngLat([pin.lng, pin.lat]);
    } else if (pinMarker.current) {
      pinMarker.current.remove();
      pinMarker.current = null;
    }
  }, [pin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    fossilMarkers.current.forEach((marker) => marker.remove());
    fossilMarkers.current = [];
    if (!showFossils) return;
    for (const site of sites) {
      const point = interpolatePath(site.path, drift, paleoPoint(site));
      const marker = new Marker({ element: markerEl("fossil") }).setLngLat([point.lng, point.lat]).addTo(map);
      fossilMarkers.current.push(marker);
    }
  }, [sites, showFossils, drift]);

  return (
    <div className="deep-time-globe-wrap">
      <div
        ref={containerRef}
        className="deep-time-globe"
        role="application"
        aria-label={label}
        tabIndex={0}
        data-testid="deep-time-globe"
      />
      {showZoom ? (
        <div className="deep-time-zoom">
          <button type="button" aria-label="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
            +
          </button>
          <button type="button" aria-label="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
            −
          </button>
        </div>
      ) : null}
    </div>
  );
}
