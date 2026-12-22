"use client";

import { useEffect, useRef } from "react";
import {
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
  type MapMouseEvent,
} from "maplibre-gl";

if (typeof window !== "undefined") {
  setWorkerUrl("/maplibre-gl-worker.mjs");
}
import { GLOBE_STYLE } from "@/lib/globe-style";
import { geodesicArcPoints, rangeBounds } from "@/domain/geo";
import type { LngLat, RangeGeoJSON } from "@/domain/types";

export type AtlasOverlay = {
  id: string;
  range: RangeGeoJSON;
  centroid: LngLat;
};

type Props = {
  className?: string;
  interactive?: boolean;
  autoRotate?: boolean;
  pin?: LngLat | null;
  range?: RangeGeoJSON | null;
  arcTo?: LngLat | null;
  atlasOverlays?: AtlasOverlay[];
  flyTarget?: { pin: LngLat; range: RangeGeoJSON } | null;
  onTap?: (point: LngLat) => void;
};

function emptyCollection(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function rangeOutline(range: RangeGeoJSON): GeoJSON.FeatureCollection {
  const polygons = range.type === "Polygon" ? [range.coordinates] : range.coordinates;
  const features: GeoJSON.Feature[] = [];
  for (const polygon of polygons) {
    for (const ring of polygon) {
      let current: number[][] = [];
      for (let i = 0; i < ring.length - 1; i++) {
        const start = ring[i];
        const end = ring[i + 1];
        if (!start || !end) continue;
        const polar = Math.abs(start[1] ?? 0) >= 89 || Math.abs(end[1] ?? 0) >= 89;
        const crossesDateLine = Math.abs((start[0] ?? 0) - (end[0] ?? 0)) > 180;
        if (polar || crossesDateLine) {
          if (current.length >= 2) {
            features.push({
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: current },
            });
          }
          current = [];
          continue;
        }
        if (current.length === 0) current.push(start);
        current.push(end);
      }
      if (current.length >= 2) {
        features.push({
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: current },
        });
      }
    }
  }
  return { type: "FeatureCollection", features };
}

export function GlobeCanvas({
  className,
  interactive = true,
  autoRotate = false,
  pin = null,
  range = null,
  arcTo = null,
  atlasOverlays = [],
  flyTarget = null,
  onTap,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const pinMarkerRef = useRef<Marker | null>(null);
  const atlasMarkersRef = useRef<Marker[]>([]);
  const onTapRef = useRef(onTap);
  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: GLOBE_STYLE,
      center: [20, 18],
      zoom: autoRotate ? 1.15 : 1.35,
      attributionControl: false,
      canvasContextAttributes: { alpha: true },
      dragRotate: interactive,
      pitchWithRotate: false,
      cooperativeGestures: false,
      renderWorldCopies: false,
    });

    mapRef.current = map;

    map.on("load", () => {
      map.setProjection({ type: "globe" });
      map.addSource("range", { type: "geojson", data: emptyCollection() });
      map.addSource("range-outline", { type: "geojson", data: emptyCollection() });
      map.addSource("arc", { type: "geojson", data: emptyCollection() });
      map.addSource("atlas-ranges", { type: "geojson", data: emptyCollection() });
      map.addLayer({
        id: "atlas-fill",
        type: "fill",
        source: "atlas-ranges",
        paint: { "fill-color": "#4ad691", "fill-opacity": 0.18 },
      });
      map.addLayer({
        id: "atlas-line",
        type: "line",
        source: "atlas-ranges",
        paint: { "line-color": "#4ad691", "line-width": 1.2, "line-opacity": 0.7 },
      });
      map.addLayer({
        id: "range-fill",
        type: "fill",
        source: "range",
        paint: { "fill-color": "#4ad691", "fill-opacity": 0.28 },
      });
      map.addLayer({
        id: "range-line",
        type: "line",
        source: "range-outline",
        paint: { "line-color": "#9dffd0", "line-width": 2.2, "line-opacity": 0.95 },
      });
      map.addLayer({
        id: "arc-glow",
        type: "line",
        source: "arc",
        paint: { "line-color": "#e6a84c", "line-width": 8, "line-opacity": 0.45, "line-blur": 1.2 },
      });
      map.addLayer({
        id: "arc-line",
        type: "line",
        source: "arc",
        paint: { "line-color": "#ffd27a", "line-width": 3.2, "line-opacity": 1 },
      });
    });

    if (interactive) {
      map.on("click", (event: MapMouseEvent) => {
        onTapRef.current?.({ lng: event.lngLat.lng, lat: event.lngLat.lat });
      });
    } else {
      map.dragPan.disable();
      map.scrollZoom.disable();
      map.boxZoom.disable();
      map.doubleClickZoom.disable();
      map.touchZoomRotate.disable();
    }

    let frame = 0;
    let last = performance.now();
    const spin = (now: number) => {
      if (!autoRotate || !mapRef.current) return;
      const dt = now - last;
      last = now;
      const center = map.getCenter();
      map.setCenter([center.lng + dt * 0.008, center.lat]);
      frame = requestAnimationFrame(spin);
    };
    if (autoRotate) frame = requestAnimationFrame(spin);

    const resize = () => map.resize();
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      pinMarkerRef.current?.remove();
      atlasMarkersRef.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
    };
  }, [autoRotate, interactive]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const rangeSource = map.getSource("range") as GeoJSONSource | undefined;
      const outlineSource = map.getSource("range-outline") as GeoJSONSource | undefined;
      const arcSource = map.getSource("arc") as GeoJSONSource | undefined;
      if (!rangeSource || !outlineSource || !arcSource) {
        map.once("idle", apply);
        return;
      }

      rangeSource.setData(
        range
          ? {
              type: "FeatureCollection",
              features: [{ type: "Feature", properties: {}, geometry: range }],
            }
          : emptyCollection(),
      );
      outlineSource.setData(range ? rangeOutline(range) : emptyCollection());

      if (pin && arcTo) {
        const coords = geodesicArcPoints(pin, arcTo, 72).map((point) => [point.lng, point.lat]);
        arcSource.setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: coords },
            },
          ],
        });
      } else {
        arcSource.setData(emptyCollection());
      }
    };

    if (map.getSource("range")) apply();
    else map.once("load", apply);
  }, [pin, range, arcTo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pinMarkerRef.current?.remove();
    pinMarkerRef.current = null;
    if (!pin) return;
    const el = document.createElement("div");
    el.className = "globe-pin";
    pinMarkerRef.current = new Marker({ element: el }).setLngLat([pin.lng, pin.lat]).addTo(map);
  }, [pin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const source = map.getSource("atlas-ranges") as GeoJSONSource | undefined;
      if (!source) {
        map.once("idle", apply);
        return;
      }
      source.setData({
        type: "FeatureCollection",
        features: atlasOverlays.map((overlay) => ({
          type: "Feature" as const,
          properties: { id: overlay.id },
          geometry: overlay.range,
        })),
      });
    };

    if (map.getSource("atlas-ranges")) apply();
    else map.once("load", apply);

    atlasMarkersRef.current.forEach((marker) => marker.remove());
    atlasMarkersRef.current = atlasOverlays.map((overlay) => {
      const el = document.createElement("div");
      el.className = "atlas-pin";
      return new Marker({ element: el })
        .setLngLat([overlay.centroid.lng, overlay.centroid.lat])
        .addTo(map);
    });
  }, [atlasOverlays]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) return;
    const bounds = rangeBounds(flyTarget.range);
    const west = Math.min(bounds.west, flyTarget.pin.lng);
    const east = Math.max(bounds.east, flyTarget.pin.lng);
    const south = Math.min(bounds.south, flyTarget.pin.lat);
    const north = Math.max(bounds.north, flyTarget.pin.lat);
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      { padding: 80, duration: 1400, maxZoom: 3.6, essential: true },
    );
  }, [flyTarget]);

  return (
    <div className={`globe-root ${className ?? "h-full w-full"}`}>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
