"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type GeoJSONSource,
  type MapMouseEvent,
} from "maplibre-gl";
import { chooseArcLabelIndex } from "@/domain/arc-label";
import {
  HOME_SPIN_DEG_PER_MS,
  IDLE_DRIFT_DEG_PER_MS,
  cappedFrameDelta,
  idleDriftLongitude,
  shouldIdleDrift,
} from "@/domain/idle-drift";

if (typeof window !== "undefined") {
  setWorkerUrl("/maplibre-gl-worker.mjs");
}
import { REALM_DEFINITIONS } from "@/data/realms";
import {
  GLOBE_MIN_ZOOM,
  GLOBE_REVEAL_MIN_ZOOM,
  clampGlobeZoom,
  globeZoomForSize,
  isSaneGlobeCamera,
  playCameraCenter,
  revealCameraCenter,
  revealZoomForRange,
  type GlobeFraming,
} from "@/domain/framing";
import { geodesicArcPoints, haversineKm, midpoint, nearestPointOnRange, rangeBounds, rangeCentroid } from "@/domain/geo";
import { splitRangeAtAntimeridian } from "@/domain/range-shape";
import type { LngLat, RangeGeoJSON } from "@/domain/types";
import {
  FrameBudgetGovernor,
  detectDeviceTier,
  pixelRatioForTier,
  readDeviceSignals,
  tileCacheSizeForTier,
} from "@/lib/globeQuality";
import { GLOBE_SKY, GLOBE_STYLE } from "@/lib/globe-style";
import { arcDurationFor, easeOutCubic, sliceArcByProgress } from "@/lib/geo/arcAnimation";
import {
  LATITUDE_GUIDES,
  buildLatitudeGuidesGeoJSON,
  clampLatitudeLabelOffsetX,
  latitudeGuideLabel,
  latitudeLabelPinAvoidance,
} from "@/lib/geo/latitudeGuides";
import { ATLAS_HIT_SLOP_PX, resolveAtlasTap, type AtlasHitCandidate } from "@/lib/geo/atlasHit";
import { isGlobeLocationVisible, maplibreGlobeCameraDistanceRadii } from "@/lib/geo/globeHorizon";
import {
  EARTH_FORCES_LAYER_IDS,
  EARTH_FORCES_SOURCE_ID,
  earthForcesLayerFilter,
  earthForcesLayerStates,
  type ForcesFocus,
} from "@/lib/earthForces/earthForcesLayers";
import type { ForceType } from "@/lib/earthForces/drivers";
import { getStarfieldDataUrl } from "@/lib/starfield";
import { shouldIgnoreGuessTap } from "@/domain/tap-mode";

export type AtlasOverlay = {
  id: string;
  range: RangeGeoJSON;
  centroid: LngLat;
  label?: string;
};

export type GroupPeerPinMarker = {
  id: string;
  initials: string;
  displayName: string;
  tap: LngLat;
  distanceKm: number;
};

const EMPTY_PEER_PINS: GroupPeerPinMarker[] = [];
const GLOBE_MARKER_OPTIONS = { opacityWhenCovered: "0" } as const;

function globeCameraDistanceRadii(map: MapLibreMap): number {
  return maplibreGlobeCameraDistanceRadii({
    zoom: map.getZoom(),
    viewportHeight: map.getCanvas().clientHeight || 1,
    latitude: map.getCenter().lat,
  });
}

function isMapLocationVisible(map: MapLibreMap, point: LngLat): boolean {
  const center = map.getCenter();
  return isGlobeLocationVisible(point, { lng: center.lng, lat: center.lat }, globeCameraDistanceRadii(map));
}

/** MapLibre globe fitBounds breaks when camera padding eats too much of the canvas. */
function safeCameraPadding(
  map: MapLibreMap,
  padding: { top?: number; right?: number; bottom?: number; left?: number },
) {
  const height = map.getCanvas().clientHeight || 1;
  const width = map.getCanvas().clientWidth || 1;
  const maxBottom = Math.max(72, Math.round(height * 0.28));
  const maxSide = Math.round(width * 0.18);
  return {
    top: Math.min(Math.max(0, Math.round(padding.top ?? 0)), Math.max(8, Math.round(height * 0.12))),
    right: Math.min(Math.max(0, Math.round(padding.right ?? 0)), maxSide),
    bottom: Math.min(Math.max(0, Math.round(padding.bottom ?? 0)), maxBottom),
    left: Math.min(Math.max(0, Math.round(padding.left ?? 0)), maxSide),
  };
}

function fitBoundsOrEase(
  map: MapLibreMap,
  bounds: [[number, number], [number, number]],
  options: {
    padding: { top: number; right: number; bottom: number; left: number };
    maxZoom: number;
  },
  fallback: { center: [number, number]; zoom: number },
) {
  const padded = map.cameraForBounds(bounds, {
    padding: options.padding,
    maxZoom: options.maxZoom,
  });
  const loose = isSaneGlobeCamera(padded)
    ? padded
    : map.cameraForBounds(bounds, {
        padding: 28,
        maxZoom: options.maxZoom,
      });
  // Globe cameraForBounds can return a collapsed zoom (even negative) when
  // padding eats the canvas, which shrinks Earth into the atmosphere halo.
  const camera = isSaneGlobeCamera(loose) ? loose : null;
  if (camera?.center != null && camera.zoom != null) {
    map.jumpTo({
      center: camera.center,
      zoom: clampGlobeZoom(Math.max(camera.zoom, GLOBE_REVEAL_MIN_ZOOM), options.maxZoom),
      bearing: camera.bearing ?? 0,
    });
    return;
  }
  map.jumpTo({
    center: fallback.center,
    zoom: clampGlobeZoom(fallback.zoom),
  });
}

export type GlobeCanvasProps = {
  className?: string;
  interactive?: boolean;
  autoRotate?: boolean;
  idleDrift?: boolean;
  framing?: GlobeFraming;
  pin?: LngLat | null;
  pinPending?: boolean;
  peerPins?: GroupPeerPinMarker[];
  range?: RangeGeoJSON | null;
  arcTo?: LngLat | null;
  kmLabel?: string | null;
  atlasOverlays?: AtlasOverlay[];
  /** Increment to frame the current atlas overlays once. Chip taps must not change this. */
  atlasFrameKey?: number;
  onAtlasSelect?: (speciesId: string) => void;
  onAtlasCluster?: (speciesIds: string[]) => void;
  selectedAtlasId?: string | null;
  showRealms?: boolean;
  flyTarget?: { pin: LngLat; range: RangeGeoJSON; percent?: number } | null;
  resetView?: boolean;
  latLines?: boolean;
  forceFrame?: { range: RangeGeoJSON; points: LngLat[] } | null;
  forceFrameKey?: string | null;
  earthForces?: boolean;
  earthForcesFocus?: ForcesFocus;
  earthForcesFeatureId?: string | null;
  earthForcesFeatureType?: ForceType | null;
  hideAttribution?: boolean;
  /** MapLibre bottom padding (px) used to recenter the globe above mobile sheets. */
  bottomPadding?: number;
  /** MapLibre top padding (px) so reveal framing clears the play header. */
  topPadding?: number;
  /** Attribution `bottom` offset in px when a sheet overlaps the canvas (mobile). */
  attribBottomPx?: number | null;
  dragGuardMs?: number;
  pinchGuardMs?: number;
  holdToPlace?: boolean;
  inertiaSensitivity?: number;
  onTap?: (point: LngLat) => void;
};

function emptyCollection(): GeoJSON.FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function atlasDotCollection(overlays: AtlasOverlay[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: overlays.map((overlay) => ({
      type: "Feature" as const,
      properties: { id: overlay.id },
      geometry: { type: "Point" as const, coordinates: [overlay.centroid.lng, overlay.centroid.lat] },
    })),
  };
}

function visibleAtlasCandidates(map: MapLibreMap, overlays: AtlasOverlay[]): AtlasHitCandidate[] {
  return overlays.flatMap((overlay) => {
    if (!isMapLocationVisible(map, overlay.centroid)) return [];
    const projected = map.project([overlay.centroid.lng, overlay.centroid.lat]);
    return [{ id: overlay.id, x: projected.x, y: projected.y }];
  });
}

function queryAtlasHitIds(map: MapLibreMap, point: { x: number; y: number }): Set<string> | null {
  if (!map.getLayer("atlas-dots-hit")) return null;
  const features = map.queryRenderedFeatures(
    [
      [point.x - ATLAS_HIT_SLOP_PX, point.y - ATLAS_HIT_SLOP_PX],
      [point.x + ATLAS_HIT_SLOP_PX, point.y + ATLAS_HIT_SLOP_PX],
    ],
    { layers: ["atlas-dots-hit"] },
  );
  const ids = new Set<string>();
  for (const feature of features) {
    const id = feature.properties?.id;
    if (typeof id === "string") ids.add(id);
  }
  return ids;
}

function resolveAtlasPick(map: MapLibreMap, overlays: AtlasOverlay[], point: { x: number; y: number }) {
  const projected = visibleAtlasCandidates(map, overlays);
  const queried = queryAtlasHitIds(map, point);
  const pool = queried && queried.size > 0 ? projected.filter((candidate) => queried.has(candidate.id)) : projected;
  return resolveAtlasTap(pool, point);
}

function clampLatLabelMarkers(map: MapLibreMap, markers: Marker[], pinMarker?: Marker | null) {
  const bound = map.getCanvas().getBoundingClientRect();
  const pinRect = pinMarker?.getElement().getBoundingClientRect() ?? null;
  for (const marker of markers) {
    const el = marker.getElement();
    el.style.visibility = "";
    marker.setOffset([0, 0]);
    const rect = marker.getElement().getBoundingClientRect();
    const dx = clampLatitudeLabelOffsetX({
      labelLeft: rect.left,
      labelRight: rect.right,
      boundLeft: bound.left,
      boundRight: bound.right,
    });
    if (dx !== 0) marker.setOffset([dx, 0]);
    if (!pinRect) continue;
    const placed = marker.getElement().getBoundingClientRect();
    const avoid = latitudeLabelPinAvoidance({
      label: placed,
      pin: pinRect,
      boundTop: bound.top,
      boundBottom: bound.bottom,
    });
    if (avoid.hide) {
      el.style.visibility = "hidden";
    } else if (avoid.dy !== 0) {
      marker.setOffset([dx, avoid.dy]);
    }
  }
}

function arcLineFeatures(points: LngLat[]): GeoJSON.Feature[] {
  const lines: number[][][] = [];
  let current: number[][] = [];
  for (const point of points) {
    const previous = current[current.length - 1];
    if (previous && Math.abs(point.lng - previous[0]) > 180) {
      if (current.length >= 2) lines.push(current);
      current = [];
    }
    current.push([point.lng, point.lat]);
  }
  if (current.length >= 2) lines.push(current);
  return lines.map((coordinates) => ({
    type: "Feature" as const,
    properties: {},
    geometry: { type: "LineString" as const, coordinates },
  }));
}

function rangeFeatures(range: RangeGeoJSON): GeoJSON.FeatureCollection {
  const split = splitRangeAtAntimeridian(range);
  const polygons = split.type === "Polygon" ? [split.coordinates] : split.coordinates;
  return {
    type: "FeatureCollection",
    features: polygons.map((coordinates) => ({
      type: "Feature" as const,
      properties: {},
      geometry: { type: "Polygon" as const, coordinates },
    })),
  };
}

function rangeOutline(range: RangeGeoJSON): GeoJSON.FeatureCollection {
  const split = splitRangeAtAntimeridian(range);
  const polygons = split.type === "Polygon" ? [split.coordinates] : split.coordinates;
  const features: GeoJSON.Feature[] = [];
  for (const polygon of polygons) {
    for (const ring of polygon) {
      features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: ring },
      });
    }
  }
  return { type: "FeatureCollection", features };
}

function realmCollection(): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: REALM_DEFINITIONS.flatMap((realm) => {
      const split = splitRangeAtAntimeridian(realm.range);
      const polygons = split.type === "Polygon" ? [split.coordinates] : split.coordinates;
      return polygons.map((coordinates) => ({
        type: "Feature" as const,
        properties: { realm: realm.realm },
        geometry: { type: "Polygon" as const, coordinates },
      }));
    }),
  };
}

const REALM_COLORS: Record<string, string> = {
  Palearctic: "#7eb6d9",
  Nearctic: "#e6a84c",
  Neotropical: "#4ad691",
  Afrotropical: "#d9844a",
  Indomalayan: "#c9a0dc",
  Australasian: "#7dcea0",
  Antarctic: "#d6e4ee",
  Oceanic: "#5aa7c7",
};

export function GlobeCanvas({
  className,
  interactive = true,
  autoRotate = false,
  idleDrift = false,
  framing = "play",
  pin = null,
  pinPending = false,
  peerPins = EMPTY_PEER_PINS,
  range = null,
  arcTo = null,
  kmLabel = null,
  atlasOverlays = [],
  atlasFrameKey = 0,
  onAtlasSelect,
  onAtlasCluster,
  selectedAtlasId = null,
  showRealms = false,
  flyTarget = null,
  resetView = false,
  latLines = true,
  forceFrame = null,
  forceFrameKey = null,
  earthForces = false,
  earthForcesFocus = "all",
  earthForcesFeatureId = null,
  earthForcesFeatureType = null,
  hideAttribution = false,
  bottomPadding = 0,
  topPadding = 0,
  attribBottomPx = null,
  dragGuardMs = 500,
  pinchGuardMs = 500,
  holdToPlace = false,
  inertiaSensitivity = 0.7,
  onTap,
}: GlobeCanvasProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [arcLanded, setArcLanded] = useState(true);
  const latLinesRef = useRef(latLines);
  const earthForcesLoadedRef = useRef(false);
  const pinMarkerRef = useRef<Marker | null>(null);
  const peerMarkersRef = useRef<Marker[]>([]);
  const peerPinsKey = peerPins
    .map((peer) => `${peer.id}:${peer.tap.lng.toFixed(4)}:${peer.tap.lat.toFixed(4)}:${peer.initials}`)
    .join("|");
  const arcEndMarkerRef = useRef<Marker | null>(null);
  const kmBadgeRef = useRef<HTMLDivElement | null>(null);
  const atlasMarkersRef = useRef<Marker[]>([]);
  const atlasOverlaysRef = useRef(atlasOverlays);
  const onTapRef = useRef(onTap);
  const onAtlasSelectRef = useRef(onAtlasSelect);
  const onAtlasClusterRef = useRef(onAtlasCluster);
  const selectedAtlasIdRef = useRef(selectedAtlasId);
  const atlasPointerDraggedRef = useRef(false);
  const interactiveRef = useRef(interactive);
  const autoRotateRef = useRef(autoRotate);
  const idleDriftRef = useRef(idleDrift);
  const driftPausedRef = useRef(false);
  const revealedRef = useRef(false);
  const forceFrameActiveRef = useRef(false);
  const framingRef = useRef(framing);
  const bottomPaddingRef = useRef(bottomPadding);
  const topPaddingRef = useRef(topPadding);
  const latLabelMarkersRef = useRef<Marker[]>([]);
  const playZoomRef = useRef(2.1);
  const interactingRef = useRef(false);
  const governorRef = useRef<FrameBudgetGovernor | null>(null);
  const lastDragEndAtRef = useRef(0);
  const lastPinchEndAtRef = useRef(0);
  const dragGuardMsRef = useRef(dragGuardMs);
  const pinchGuardMsRef = useRef(pinchGuardMs);
  const holdToPlaceRef = useRef(holdToPlace);
  const inertiaRef = useRef(inertiaSensitivity);
  const holdTimerRef = useRef<number>(0);
  const holdStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    onTapRef.current = onTap;
  }, [onTap]);
  useEffect(() => {
    onAtlasSelectRef.current = onAtlasSelect;
  }, [onAtlasSelect]);
  useEffect(() => {
    onAtlasClusterRef.current = onAtlasCluster;
  }, [onAtlasCluster]);
  useEffect(() => {
    selectedAtlasIdRef.current = selectedAtlasId;
  }, [selectedAtlasId]);
  useEffect(() => {
    dragGuardMsRef.current = dragGuardMs;
  }, [dragGuardMs]);
  useEffect(() => {
    pinchGuardMsRef.current = pinchGuardMs;
  }, [pinchGuardMs]);
  useEffect(() => {
    holdToPlaceRef.current = holdToPlace;
  }, [holdToPlace]);
  useEffect(() => {
    inertiaRef.current = inertiaSensitivity;
  }, [inertiaSensitivity]);
  useEffect(() => {
    interactiveRef.current = interactive;
  }, [interactive]);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);
  useEffect(() => {
    idleDriftRef.current = idleDrift;
    if (idleDrift) driftPausedRef.current = false;
  }, [idleDrift]);
  useEffect(() => {
    revealedRef.current = Boolean(flyTarget);
  }, [flyTarget]);
  useEffect(() => {
    framingRef.current = framing;
  }, [framing]);
  useEffect(() => {
    bottomPaddingRef.current = bottomPadding;
    topPaddingRef.current = topPadding;
  }, [bottomPadding, topPadding]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const zoom = globeZoomForSize(width, height, framingRef.current);
    playZoomRef.current = zoom;
    const center = playCameraCenter();

    const signals = readDeviceSignals();
    const tier = detectDeviceTier(signals);
    const pixelRatio = pixelRatioForTier(tier, signals.devicePixelRatio);
    governorRef.current = new FrameBudgetGovernor(pixelRatio);

    const map = new MapLibreMap({
      container,
      style: GLOBE_STYLE,
      center: [center.lng, center.lat],
      zoom,
      minZoom: GLOBE_MIN_ZOOM,
      attributionControl: false,
      canvasContextAttributes: { alpha: true },
      dragRotate: interactiveRef.current,
      pitchWithRotate: false,
      touchPitch: false,
      maxPitch: 0,
      minPitch: 0,
      cooperativeGestures: false,
      renderWorldCopies: false,
      refreshExpiredTiles: false,
      maxTileCacheSize: tileCacheSizeForTier(tier),
      pixelRatio,
    });

    mapRef.current = map;
    (container as HTMLElement & { biotapMap?: MapLibreMap }).biotapMap = map;

    const installGlobeLayers = () => {
      map.setProjection({ type: "globe" });
      map.setSky(GLOBE_SKY);
      if (!map.getSource("range")) {
        map.addSource("range", { type: "geojson", data: emptyCollection() });
        map.addSource("range-outline", { type: "geojson", data: emptyCollection() });
        map.addSource("arc", { type: "geojson", data: emptyCollection() });
        map.addSource("atlas-ranges", { type: "geojson", data: emptyCollection() });
        map.addSource("atlas-dots", { type: "geojson", data: emptyCollection() });
        map.addSource("realms", { type: "geojson", data: emptyCollection() });
      }
      if (!map.getSource("atlas-dots")) {
        map.addSource("atlas-dots", { type: "geojson", data: emptyCollection() });
      }
      if (!map.getSource("latitude-guides")) {
        map.addSource("latitude-guides", { type: "geojson", data: emptyCollection() });
      }
      if (!map.getSource("nearest-point")) {
        map.addSource("nearest-point", { type: "geojson", data: emptyCollection() });
      }
      if (!map.getSource(EARTH_FORCES_SOURCE_ID)) {
        map.addSource(EARTH_FORCES_SOURCE_ID, { type: "geojson", data: emptyCollection() });
      }
      if (map.getLayer("realm-fill")) {
        if (!map.getSource("atlas-dots")) {
          map.addSource("atlas-dots", { type: "geojson", data: emptyCollection() });
        }
        if (!map.getLayer("atlas-dots-hit") && map.getSource("atlas-dots")) {
          map.addLayer({
            id: "atlas-dots-hit",
            type: "circle",
            source: "atlas-dots",
            paint: {
              "circle-radius": ATLAS_HIT_SLOP_PX,
              "circle-opacity": 0,
              "circle-stroke-width": 0,
            },
          });
        }
        return;
      }
      if (!map.getLayer("latitude-guides-casing")) {
        map.addLayer(
          {
            id: "latitude-guides-casing",
            type: "line",
            source: "latitude-guides",
            layout: { visibility: "none", "line-cap": "butt", "line-join": "round" },
            paint: {
              "line-color": "#00000f",
              "line-opacity": 0.35,
              "line-width": ["interpolate", ["linear"], ["zoom"], 0, 2.2, 4, 2.8, 8, 3.4],
              "line-dasharray": [2, 2.5],
            },
          },
        );
        map.addLayer(
          {
            id: "latitude-guides-line",
            type: "line",
            source: "latitude-guides",
            layout: { visibility: "none", "line-cap": "butt" },
            paint: {
              "line-color": ["match", ["get", "kind"], "equator", "#e6a84c", "tropic", "#f5f0e6", "polar", "#93c5fd", "#f5f0e6"],
              "line-opacity": ["match", ["get", "kind"], "equator", 0.55, 0.32],
              "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1.1, 4, 1.4, 8, 1.7],
              "line-dasharray": [2, 2.5],
            },
          },
        );
      }
      if (!map.getLayer("earth-forces-uplift-casing")) {
        const hidden = { visibility: "none" as const, "line-cap": "round" as const, "line-join": "round" as const };
        map.addLayer({
          id: "earth-forces-uplift-casing",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "uplift"],
          layout: hidden,
          paint: {
            "line-color": "#00000f",
            "line-opacity": 0.35,
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 4.5, 4, 6, 8, 7.5],
          },
        });
        map.addLayer({
          id: "earth-forces-uplift",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "uplift"],
          layout: hidden,
          paint: {
            "line-color": "#d97757",
            "line-opacity": 0.7,
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 2.2, 4, 3.2, 8, 4.2],
          },
        });
        map.addLayer({
          id: "earth-forces-cold",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "cold_current"],
          layout: hidden,
          paint: {
            "line-color": "#67e8f9",
            "line-opacity": 0.65,
            "line-dasharray": [2, 1.6],
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1.6, 4, 2.2, 8, 2.8],
          },
        });
        map.addLayer({
          id: "earth-forces-warm",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "warm_current"],
          layout: hidden,
          paint: {
            "line-color": "#fb9278",
            "line-opacity": 0.6,
            "line-dasharray": [2, 1.6],
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1.6, 4, 2.2, 8, 2.8],
          },
        });
        map.addLayer({
          id: "earth-forces-trench-casing",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "trench"],
          layout: { visibility: "none", "line-cap": "butt", "line-join": "round" },
          paint: {
            "line-color": "#00000f",
            "line-opacity": 0.4,
            "line-dasharray": [3, 2],
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 3.4, 4, 4.2, 8, 5],
          },
        });
        map.addLayer({
          id: "earth-forces-trench",
          type: "line",
          source: EARTH_FORCES_SOURCE_ID,
          filter: ["==", ["get", "forceType"], "trench"],
          layout: { visibility: "none", "line-cap": "butt", "line-join": "round" },
          paint: {
            "line-color": "#f0b35a",
            "line-opacity": 0.85,
            "line-dasharray": [3, 2],
            "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1.8, 4, 2.4, 8, 3],
          },
        });
      }
      map.addLayer({
        id: "realm-fill",
        type: "fill",
        source: "realms",
        paint: {
          "fill-color": [
            "match",
            ["get", "realm"],
            "Palearctic",
            REALM_COLORS.Palearctic,
            "Nearctic",
            REALM_COLORS.Nearctic,
            "Neotropical",
            REALM_COLORS.Neotropical,
            "Afrotropical",
            REALM_COLORS.Afrotropical,
            "Indomalayan",
            REALM_COLORS.Indomalayan,
            "Australasian",
            REALM_COLORS.Australasian,
            "Antarctic",
            REALM_COLORS.Antarctic,
            "Oceanic",
            REALM_COLORS.Oceanic,
            "#4ad691",
          ],
          "fill-opacity": 0.46,
        },
      });
      map.addLayer({
        id: "realm-casing",
        type: "line",
        source: "realms",
        paint: { "line-color": "#041016", "line-width": 4.2, "line-opacity": 0.8 },
      });
      map.addLayer({
        id: "realm-line",
        type: "line",
        source: "realms",
        paint: { "line-color": "#f4fff8", "line-width": 1.8, "line-opacity": 0.92 },
      });
      map.addLayer({
        id: "atlas-fill",
        type: "fill",
        source: "atlas-ranges",
        paint: { "fill-color": "#4ad691", "fill-opacity": 0.18 },
      });
      map.addLayer({
        id: "atlas-casing",
        type: "line",
        source: "atlas-ranges",
        paint: { "line-color": "#041016", "line-width": 4.4, "line-opacity": 0.82 },
      });
      map.addLayer({
        id: "atlas-line",
        type: "line",
        source: "atlas-ranges",
        paint: { "line-color": "#4ade80", "line-width": 1.8, "line-opacity": 0.95 },
      });
      if (!map.getLayer("atlas-dots-hit")) {
        map.addLayer({
          id: "atlas-dots-hit",
          type: "circle",
          source: "atlas-dots",
          paint: {
            "circle-radius": ATLAS_HIT_SLOP_PX,
            "circle-opacity": 0,
            "circle-stroke-width": 0,
          },
        });
      }
      map.addLayer({
        id: "range-fill",
        type: "fill",
        source: "range",
        paint: { "fill-color": "#4ad691", "fill-opacity": 0.28 },
      });
      map.addLayer({
        id: "range-casing",
        type: "line",
        source: "range-outline",
        paint: {
          "line-color": "#041016",
          "line-width": 5.5,
          "line-opacity": 0.85,
        },
      });
      map.addLayer({
        id: "range-line",
        type: "line",
        source: "range-outline",
        paint: { "line-color": "#4ade80", "line-width": 2.5, "line-opacity": 0.98 },
      });
      map.addLayer({
        id: "range-line-bright",
        type: "line",
        source: "range-outline",
        paint: { "line-color": "#6ee7b7", "line-width": 1.15, "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "arc-glow",
        type: "line",
        source: "arc",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#f5b53a", "line-width": 7, "line-opacity": 0.28 },
      });
      map.addLayer({
        id: "arc-line",
        type: "line",
        source: "arc",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#f5b53a", "line-width": 2.5, "line-opacity": 0.95 },
      });
      if (!map.getLayer("nearest-point-pulse")) {
        map.addLayer({
          id: "nearest-point-pulse",
          type: "circle",
          source: "nearest-point",
          layout: { visibility: "none" },
          paint: {
            "circle-radius": 4,
            "circle-color": "transparent",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#e6a84c",
            "circle-opacity": 0.7,
            "circle-stroke-opacity": 0.7,
          },
        });
      }
    };

    map.on("load", installGlobeLayers);
    map.on("style.load", installGlobeLayers);
    map.on("error", (event) => {
      const message = String((event as { error?: { message?: string } }).error?.message ?? "");
      if (/tile|ajax|fetch|network|failed|offline|abort/i.test(message)) return;
    });

    const canvas = map.getCanvas();
    const globeLabel =
      framingRef.current === "atlas"
        ? "Interactive Field Atlas globe. Use arrow keys to pan, plus and minus to zoom, and Enter to open the species at the center."
        : "Interactive globe. Use arrow keys to pan, plus and minus to zoom. Press Enter or Space to drop a pin at the center of the view.";
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", globeLabel);
    canvas.tabIndex = 0;
    const onCanvasKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (!interactiveRef.current) return;
      event.preventDefault();
      if (framingRef.current === "atlas") {
        const overlays = atlasOverlaysRef.current;
        const center = map.getCenter();
        let nearest = overlays[0];
        let best = Number.POSITIVE_INFINITY;
        for (const overlay of overlays) {
          const dLng = overlay.centroid.lng - center.lng;
          const dLat = overlay.centroid.lat - center.lat;
          const dist = dLng * dLng + dLat * dLat;
          if (dist < best) {
            best = dist;
            nearest = overlay;
          }
        }
        if (nearest) onAtlasSelectRef.current?.(nearest.id);
        return;
      }
      const center = map.getCenter();
      onTapRef.current?.({ lng: center.lng, lat: center.lat });
    };
    canvas.addEventListener("keydown", onCanvasKey);
    const onContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      map.setStyle(GLOBE_STYLE);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    map.on("movestart", () => {
      interactingRef.current = true;
    });
    map.on("moveend", () => {
      interactingRef.current = false;
    });
    map.on("dragend", () => {
      lastDragEndAtRef.current = performance.now();
      if (inertiaRef.current < 0.35) map.stop();
    });

    let pinchActive = false;
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length >= 2) pinchActive = true;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (pinchActive && event.touches.length < 2) {
        lastPinchEndAtRef.current = performance.now();
        pinchActive = false;
      }
    };
    canvas.addEventListener("touchstart", onTouchStart, { passive: true });
    canvas.addEventListener("touchend", onTouchEnd, { passive: true });
    canvas.addEventListener("touchcancel", onTouchEnd, { passive: true });

    const placeFromPoint = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const point = map.unproject([clientX - rect.left, clientY - rect.top]);
      onTapRef.current?.({ lng: point.lng, lat: point.lat });
    };
    const onHoldDown = (event: PointerEvent) => {
      if (!holdToPlaceRef.current) return;
      holdStartRef.current = { x: event.clientX, y: event.clientY };
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = window.setTimeout(() => {
        if (!holdStartRef.current) return;
        placeFromPoint(holdStartRef.current.x, holdStartRef.current.y);
        holdStartRef.current = null;
      }, 450);
    };
    const onHoldMove = (event: PointerEvent) => {
      if (!holdStartRef.current) return;
      const dx = event.clientX - holdStartRef.current.x;
      const dy = event.clientY - holdStartRef.current.y;
      if (dx * dx + dy * dy > 64) {
        window.clearTimeout(holdTimerRef.current);
        holdStartRef.current = null;
      }
    };
    const onHoldUp = () => {
      window.clearTimeout(holdTimerRef.current);
      holdStartRef.current = null;
    };
    canvas.addEventListener("pointerdown", onHoldDown);
    canvas.addEventListener("pointermove", onHoldMove);
    canvas.addEventListener("pointerup", onHoldUp);
    canvas.addEventListener("pointercancel", onHoldUp);

    let pointerDownAt: { x: number; y: number } | null = null;
    let pointerDragged = false;
    const onGuessPointerDown = (event: PointerEvent) => {
      pointerDownAt = { x: event.clientX, y: event.clientY };
      pointerDragged = false;
      atlasPointerDraggedRef.current = false;
    };
    const onGuessPointerMove = (event: PointerEvent) => {
      if (!pointerDownAt) return;
      const dx = event.clientX - pointerDownAt.x;
      const dy = event.clientY - pointerDownAt.y;
      if (dx * dx + dy * dy > 64) {
        pointerDragged = true;
        atlasPointerDraggedRef.current = true;
      }
    };
    canvas.addEventListener("pointerdown", onGuessPointerDown);
    canvas.addEventListener("pointermove", onGuessPointerMove);

    if (interactiveRef.current) {
      map.on("click", (event: MapMouseEvent) => {
        if (holdToPlaceRef.current) return;
        if (pointerDragged) {
          pointerDragged = false;
          pointerDownAt = null;
          atlasPointerDraggedRef.current = false;
          return;
        }
        if (framingRef.current === "atlas") {
          const result = resolveAtlasPick(map, atlasOverlaysRef.current, event.point);
          if (result.kind === "species") onAtlasSelectRef.current?.(result.id);
          if (result.kind === "cluster") onAtlasClusterRef.current?.(result.ids);
          return;
        }
        if (
          shouldIgnoreGuessTap({
            now: performance.now(),
            lastDragEndAt: lastDragEndAtRef.current,
            lastPinchEndAt: lastPinchEndAtRef.current,
            dragGuardMs: dragGuardMsRef.current,
            pinchGuardMs: pinchGuardMsRef.current,
          })
        ) {
          return;
        }
        const ripple = document.createElement("div");
        ripple.className = "tap-ripple";
        ripple.style.left = `${event.point.x}px`;
        ripple.style.top = `${event.point.y}px`;
        containerRef.current?.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 560);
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
      if (!mapRef.current) return;
      const dt = cappedFrameDelta(now, last);
      last = now;
      const spinning = shouldIdleDrift({
        idleDrift: idleDriftRef.current,
        autoRotate: autoRotateRef.current,
        paused: driftPausedRef.current,
        revealed: revealedRef.current,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
      if (spinning) {
        const current = map.getCenter();
        const speed = autoRotateRef.current ? HOME_SPIN_DEG_PER_MS : IDLE_DRIFT_DEG_PER_MS;
        map.setCenter([idleDriftLongitude(current.lng, dt, speed), current.lat]);
      }
      const nextRatio = governorRef.current?.record(dt, spinning || interactingRef.current);
      if (nextRatio) map.setPixelRatio(nextRatio);
      frame = requestAnimationFrame(spin);
    };
    frame = requestAnimationFrame(spin);

    const pauseDrift = () => {
      driftPausedRef.current = true;
    };
    const driftTarget = container;
    driftTarget.addEventListener("pointerdown", pauseDrift);
    driftTarget.addEventListener("touchstart", pauseDrift, { passive: true });
    driftTarget.addEventListener("wheel", pauseDrift, { passive: true });

    const resize = () => {
      map.resize();
      if (revealedRef.current) return;
      const nextZoom = globeZoomForSize(
        container.clientWidth,
        container.clientHeight,
        framingRef.current,
      );
      playZoomRef.current = nextZoom;
      if (!range) {
        map.jumpTo({ zoom: nextZoom });
      }
    };
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(holdTimerRef.current);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchend", onTouchEnd);
      canvas.removeEventListener("touchcancel", onTouchEnd);
      canvas.removeEventListener("pointerdown", onHoldDown);
      canvas.removeEventListener("pointermove", onHoldMove);
      canvas.removeEventListener("pointerup", onHoldUp);
      canvas.removeEventListener("pointercancel", onHoldUp);
      canvas.removeEventListener("pointerdown", onGuessPointerDown);
      canvas.removeEventListener("pointermove", onGuessPointerMove);
      canvas.removeEventListener("keydown", onCanvasKey);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      driftTarget?.removeEventListener("pointerdown", pauseDrift);
      driftTarget?.removeEventListener("touchstart", pauseDrift);
      driftTarget?.removeEventListener("wheel", pauseDrift);
      window.removeEventListener("resize", resize);
      observer.disconnect();
      pinMarkerRef.current?.remove();
      peerMarkersRef.current.forEach((marker) => marker.remove());
      peerMarkersRef.current = [];
      arcEndMarkerRef.current?.remove();
      atlasMarkersRef.current.forEach((marker) => marker.remove());
      map.remove();
      mapRef.current = null;
      delete (container as HTMLElement & { biotapMap?: MapLibreMap }).biotapMap;
    };
    // Map instance is created once; overlays update through later effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    let cancelled = false;
    let frame = 0;
    let pulseFrame = 0;
    const apply = () => {
      if (cancelled) return;
      const rangeSource = map.getSource("range") as GeoJSONSource | undefined;
      const outlineSource = map.getSource("range-outline") as GeoJSONSource | undefined;
      const arcSource = map.getSource("arc") as GeoJSONSource | undefined;
      if (!rangeSource || !outlineSource || !arcSource) {
        map.once("idle", apply);
        return;
      }

      rangeSource.setData(range ? rangeFeatures(range) : emptyCollection());
      outlineSource.setData(range ? rangeOutline(range) : emptyCollection());
      if (range && map.getLayer("range-line")) {
        const started = performance.now();
        const pulse = (now: number) => {
          if (cancelled || !map.getLayer("range-line")) return;
          const t = Math.min(1, (now - started) / 700);
          const ease = 1 - (1 - t) * (1 - t);
          map.setPaintProperty("range-casing", "line-width", 7.4 - 1.9 * ease);
          map.setPaintProperty("range-line", "line-width", 3.6 - 1.1 * ease);
          map.setPaintProperty("range-line-bright", "line-opacity", 0.45 + 0.45 * ease);
          if (t < 1) pulseFrame = requestAnimationFrame(pulse);
        };
        pulseFrame = requestAnimationFrame(pulse);
      }

      const nearestSource = map.getSource("nearest-point") as GeoJSONSource | undefined;
      if (pin && arcTo) {
        const points = geodesicArcPoints(pin, arcTo, 64);
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const duration = arcDurationFor({ reducedMotion: reduced, tier: detectDeviceTier(readDeviceSignals()) });
        setArcLanded(duration === 0);
        nearestSource?.setData({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {},
              geometry: { type: "Point", coordinates: [arcTo.lng, arcTo.lat] },
            },
          ],
        });
        const land = () => {
          if (cancelled) return;
          arcSource.setData({
            type: "FeatureCollection",
            features: arcLineFeatures(points),
          });
          setArcLanded(true);
          if (!reduced && map.getLayer("nearest-point-pulse")) {
            map.setLayoutProperty("nearest-point-pulse", "visibility", "visible");
            const pulseStart = performance.now();
            const pulse = (now: number) => {
              if (cancelled || !map.getLayer("nearest-point-pulse")) return;
              const t = Math.min(1, (now - pulseStart) / 520);
              map.setPaintProperty("nearest-point-pulse", "circle-radius", 4 + 18 * t);
              map.setPaintProperty("nearest-point-pulse", "circle-stroke-opacity", 0.7 * (1 - t));
              if (t < 1) pulseFrame = requestAnimationFrame(pulse);
              else map.setLayoutProperty("nearest-point-pulse", "visibility", "none");
            };
            pulseFrame = requestAnimationFrame(pulse);
          }
          map.triggerRepaint();
        };
        if (duration === 0) {
          land();
        } else {
          const started = performance.now();
          const draw = (now: number) => {
            if (cancelled) return;
            const t = Math.min(1, (now - started) / duration);
            const sliced = sliceArcByProgress(points, easeOutCubic(t));
            arcSource.setData({
              type: "FeatureCollection",
              features: arcLineFeatures(sliced),
            });
            if (t < 1) frame = requestAnimationFrame(draw);
            else land();
          };
          frame = requestAnimationFrame(draw);
        }
      } else {
        setArcLanded(true);
        arcSource.setData(emptyCollection());
        nearestSource?.setData(emptyCollection());
      }
    };

    if (map.getSource("range")) apply();
    else map.once("load", apply);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pulseFrame);
    };
  }, [pin, range, arcTo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pinMarkerRef.current?.remove();
    pinMarkerRef.current = null;
    if (!pin) return;
    const el = document.createElement("div");
    el.className = pinPending ? "globe-pin globe-pin-pending" : "globe-pin";
    pinMarkerRef.current = new Marker({ element: el, ...GLOBE_MARKER_OPTIONS }).setLngLat([pin.lng, pin.lat]).addTo(map);
    clampLatLabelMarkers(map, latLabelMarkersRef.current, pinMarkerRef.current);
  }, [pin, pinPending]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    peerMarkersRef.current.forEach((marker) => marker.remove());
    peerMarkersRef.current = peerPins.map((peer) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "group-peer-pin";
      el.textContent = peer.initials;
      el.title = `${peer.displayName} · ${Math.round(peer.distanceKm).toLocaleString("en-US")} km`;
      el.setAttribute("aria-label", `${peer.displayName} guessed ${Math.round(peer.distanceKm)} kilometers from the native range`);
      return new Marker({ element: el, ...GLOBE_MARKER_OPTIONS }).setLngLat([peer.tap.lng, peer.tap.lat]).addTo(map);
    });
    return () => {
      peerMarkersRef.current.forEach((marker) => marker.remove());
      peerMarkersRef.current = [];
    };
    // peerPinsKey captures marker identity; peerPins is read from the latest render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peerPinsKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    arcEndMarkerRef.current?.remove();
    arcEndMarkerRef.current = null;
    if (!pin || !arcTo) return;
    if (Math.abs(pin.lng - arcTo.lng) < 1e-6 && Math.abs(pin.lat - arcTo.lat) < 1e-6) return;
    const el = document.createElement("div");
    el.className = "arc-end";
    arcEndMarkerRef.current = new Marker({ element: el, ...GLOBE_MARKER_OPTIONS }).setLngLat([arcTo.lng, arcTo.lat]).addTo(map);
  }, [pin, arcTo]);

  useEffect(() => {
    const map = mapRef.current;
    const badge = kmBadgeRef.current;
    if (!map || !badge) return;
    if (!pin || !arcTo || !kmLabel || !arcLanded) {
      badge.style.visibility = "hidden";
      return;
    }
    const samples = geodesicArcPoints(pin, arcTo, 36);
    const place = () => {
      const canvas = map.getCanvas();
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const mobile = width < 640;
      const screens = samples.map((point) => map.project([point.lng, point.lat]));
      const visibleScreens = screens.map((screen, index) =>
        isMapLocationVisible(map, samples[index]!) ? screen : { x: Number.NaN, y: Number.NaN },
      );
      const mid = midpoint(pin, arcTo);
      const midOnGlobe = isMapLocationVisible(map, mid);
      if (!midOnGlobe && !samples.some((point) => isMapLocationVisible(map, point))) {
        badge.style.visibility = "hidden";
        return;
      }
      const midScreen = map.project([mid.lng, mid.lat]);
      const index = chooseArcLabelIndex(visibleScreens, {
        minX: 56,
        maxX: mobile ? width - 72 : width - 400,
        minY: mobile ? 248 : 176,
        maxY: mobile ? height * 0.48 : height * 0.7,
      });
      const midVisible =
        midOnGlobe &&
        midScreen.x > 56 &&
        midScreen.x < (mobile ? width - 72 : width - 400) &&
        midScreen.y > (mobile ? 248 : 176) &&
        midScreen.y < (mobile ? height * 0.48 : height * 0.7);
      const screen = midVisible
        ? midScreen
        : (index == null ? null : screens[index]) ?? midScreen;
      const startScreen = screens[0] ?? screen;
      const endScreen = screens[screens.length - 1] ?? screen;
      const dx = endScreen.x - startScreen.x;
      const dy = endScreen.y - startScreen.y;
      const length = Math.hypot(dx, dy) || 1;
      const badgeW = badge.offsetWidth || 72;
      const badgeH = badge.offsetHeight || 26;
      const safeTop = mobile ? 196 : 150;
      const safeBottom = mobile ? height * 0.5 : height * 0.78;
      const safeLeft = 12;
      const safeRight = mobile ? width - 12 : width - 392;
      const offset = 34;
      const side = screen.y - offset > safeTop ? -1 : 1;
      const anchorX = screen.x + (-dy / length) * offset * side;
      const anchorY = screen.y + (dx / length) * offset * side;
      const left = Math.min(
        Math.max(anchorX - badgeW / 2, safeLeft),
        safeRight - badgeW,
      );
      let top = anchorY - badgeH / 2;
      if (top < safeTop) top = safeTop;
      if (top + badgeH > safeBottom) top = Math.max(safeTop, safeBottom - badgeH);
      badge.style.visibility = "visible";
      badge.style.transform = `translate(${left}px, ${top}px)`;
    };
    place();
    map.on("move", place);
    map.on("moveend", place);
    return () => {
      map.off("move", place);
      map.off("moveend", place);
    };
  }, [pin, arcTo, kmLabel, arcLanded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const rangeSource = map.getSource("atlas-ranges") as GeoJSONSource | undefined;
      const dotSource = map.getSource("atlas-dots") as GeoJSONSource | undefined;
      if (!rangeSource || !dotSource) {
        map.once("idle", apply);
        return;
      }
      rangeSource.setData({
        type: "FeatureCollection",
        features: atlasOverlays.flatMap((overlay) => rangeFeatures(overlay.range).features),
      });
      dotSource.setData(atlasDotCollection(atlasOverlays));
    };

    if (map.getSource("atlas-ranges")) apply();
    else map.once("load", apply);

    atlasMarkersRef.current.forEach((marker) => marker.remove());
    atlasMarkersRef.current = atlasOverlays.map((overlay) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = overlay.id === selectedAtlasIdRef.current ? "atlas-pin is-selected" : "atlas-pin";
      el.dataset.testid = `atlas-pin-${overlay.id}`;
      el.dataset.speciesId = overlay.id;
      el.setAttribute("aria-label", overlay.label ? `Open ${overlay.label}` : "Open discovered species");
      let pinDown: { x: number; y: number } | null = null;
      el.addEventListener("pointerdown", (event) => {
        pinDown = { x: event.clientX, y: event.clientY };
        atlasPointerDraggedRef.current = false;
      });
      el.addEventListener("pointermove", (event) => {
        if (!pinDown) return;
        const dx = event.clientX - pinDown.x;
        const dy = event.clientY - pinDown.y;
        if (dx * dx + dy * dy > 64) atlasPointerDraggedRef.current = true;
      });
      el.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (el.closest(".maplibregl-marker-covered")) return;
        if (atlasPointerDraggedRef.current) {
          atlasPointerDraggedRef.current = false;
          return;
        }
        const rect = map.getCanvas().getBoundingClientRect();
        const result = resolveAtlasPick(map, atlasOverlaysRef.current, {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
        if (result.kind === "species") onAtlasSelectRef.current?.(result.id);
        else if (result.kind === "cluster") onAtlasClusterRef.current?.(result.ids);
        else onAtlasSelectRef.current?.(overlay.id);
      });
      return new Marker({ element: el, ...GLOBE_MARKER_OPTIONS })
        .setLngLat([overlay.centroid.lng, overlay.centroid.lat])
        .addTo(map);
    });
  }, [atlasOverlays]);

  useEffect(() => {
    atlasMarkersRef.current.forEach((marker) => {
      const el = marker.getElement();
      const selected = el.dataset.speciesId === selectedAtlasId;
      el.classList.toggle("is-selected", selected);
    });
  }, [selectedAtlasId, atlasOverlays]);

  useEffect(() => {
    atlasOverlaysRef.current = atlasOverlays;
  }, [atlasOverlays]);

  useEffect(() => {
    if (!atlasFrameKey) return;
    let cancelled = false;
    let tries = 0;
    let timer = 0;
    const frameAtlas = () => {
      if (cancelled) return;
      const map = mapRef.current;
      if (!map) {
        if (tries++ < 40) timer = window.setTimeout(frameAtlas, 50);
        return;
      }
      const overlays = atlasOverlaysRef.current;
      const reduced =
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = reduced ? 0 : 900;
      if (overlays.length === 0) {
        const center = playCameraCenter();
        map.easeTo({
          center: [center.lng, center.lat],
          zoom: playZoomRef.current,
          duration,
          essential: true,
        });
        return;
      }
      let west = 180;
      let east = -180;
      let south = 90;
      let north = -90;
      let crossesAntimeridian = false;
      for (const overlay of overlays) {
        const bounds = rangeBounds(overlay.range);
        if (bounds.east - bounds.west > 180) crossesAntimeridian = true;
        west = Math.min(west, bounds.west, overlay.centroid.lng);
        east = Math.max(east, bounds.east, overlay.centroid.lng);
        south = Math.min(south, bounds.south, overlay.centroid.lat);
        north = Math.max(north, bounds.north, overlay.centroid.lat);
      }
      const spanLng = east - west;
      const spanLat = north - south;
      if (crossesAntimeridian || spanLng > 140 || spanLat > 80) {
        map.easeTo({
          center: [(west + east) / 2, (south + north) / 2],
          zoom: playZoomRef.current,
          duration,
          essential: true,
        });
        return;
      }
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        {
          padding: safeCameraPadding(map, { top: 48, right: 36, bottom: 48, left: 36 }),
          duration,
          maxZoom: Math.min(playZoomRef.current + 0.85, 3.4),
          essential: true,
        },
      );
    };
    frameAtlas();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [atlasFrameKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      const source = map.getSource("realms") as GeoJSONSource | undefined;
      if (!source) {
        map.once("idle", apply);
        return;
      }
      source.setData(showRealms ? realmCollection() : emptyCollection());
    };

    if (map.getSource("realms")) apply();
    else map.once("load", apply);
  }, [showRealms]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) {
      forceFrameActiveRef.current = false;
      return;
    }
    if (forceFrameKey) {
      forceFrameActiveRef.current = true;
      return;
    }
    if (forceFrameActiveRef.current) {
      // Leaving a Forces camera frame must not re-run reveal fitBounds.
      // Globe cameraForBounds can collapse zoom and fling Earth into deep space.
      forceFrameActiveRef.current = false;
      return;
    }
    const bounds = rangeBounds(flyTarget.range);
    const centroid = rangeCentroid(flyTarget.range);
    const spanLng = Math.abs(bounds.east - bounds.west);
    const spanLat = Math.abs(bounds.north - bounds.south);
    const zoom = revealZoomForRange(playZoomRef.current, spanLng, spanLat);
    const camera = revealCameraCenter(centroid.lng, centroid.lat);
    const nearest = nearestPointOnRange(flyTarget.pin, flyTarget.range);
    const missKm = haversineKm(flyTarget.pin, nearest);
    const sheetPad = Math.max(0, Math.round(bottomPaddingRef.current));
    const headerPad = Math.max(8, Math.round(topPaddingRef.current));
    const fitPad = (base: number) =>
      safeCameraPadding(map, {
        top: Math.max(base, headerPad),
        right: base,
        left: base,
        bottom: Math.max(base, sheetPad),
      });
    const closeGuess = (flyTarget.percent ?? 0) >= 70 || missKm <= 40;
    const west = Math.min(bounds.west, flyTarget.pin.lng, nearest.lng);
    const east = Math.max(bounds.east, flyTarget.pin.lng, nearest.lng);
    if (!closeGuess && east - west > 180) {
      map.jumpTo({
        center: [(flyTarget.pin.lng + nearest.lng) / 2, (flyTarget.pin.lat + nearest.lat) / 2],
        zoom: clampGlobeZoom(Math.min(playZoomRef.current, missKm > 2500 ? 1.35 : 2.1)),
      });
      return;
    }
    if (!closeGuess) {
      fitBoundsOrEase(
        map,
        [
          [west, Math.min(bounds.south, flyTarget.pin.lat, nearest.lat)],
          [east, Math.max(bounds.north, flyTarget.pin.lat, nearest.lat)],
        ],
        {
          padding: fitPad(missKm > 2500 ? 72 : 96),
          maxZoom: Math.min(playZoomRef.current + 0.9, 3.6),
        },
        {
          center: [(flyTarget.pin.lng + nearest.lng) / 2, (flyTarget.pin.lat + nearest.lat) / 2],
          zoom: clampGlobeZoom(Math.min(playZoomRef.current, missKm > 2500 ? 1.2 : 1.7)),
        },
      );
      return;
    }
    if (spanLng > 90 || spanLat > 50 || Math.abs(centroid.lat) > 58) {
      map.jumpTo({
        center: [camera.lng, camera.lat],
        zoom: playZoomRef.current,
      });
      return;
    }
    fitBoundsOrEase(
      map,
      [
        [Math.min(bounds.west, flyTarget.pin.lng), Math.min(bounds.south, flyTarget.pin.lat)],
        [Math.max(bounds.east, flyTarget.pin.lng), Math.max(bounds.north, flyTarget.pin.lat)],
      ],
      {
        padding: fitPad(72),
        maxZoom: Math.min(zoom + 0.55, playZoomRef.current + 1.15),
      },
      {
        center: [camera.lng, camera.lat],
        zoom,
      },
    );
  }, [flyTarget, forceFrameKey, bottomPadding, topPadding]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !forceFrame || !forceFrameKey) return;
    const bounds = rangeBounds(forceFrame.range);
    const points = forceFrame.points;
    let west = bounds.west;
    let east = bounds.east;
    let south = bounds.south;
    let north = bounds.north;
    for (const point of points) {
      west = Math.min(west, point.lng);
      east = Math.max(east, point.lng);
      south = Math.min(south, point.lat);
      north = Math.max(north, point.lat);
    }
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const span = Math.max(east - west, (north - south) * 1.35, 8);
    const zoom = clampGlobeZoom(Math.max(1.7, Math.min(3.2, 3.55 - Math.log2(span / 16))));
    map.easeTo({
      center: [(west + east) / 2, (south + north) / 2],
      zoom,
      duration: reduced ? 0 : 1100,
      essential: true,
    });
  }, [forceFrame, forceFrameKey, bottomPadding, topPadding]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !resetView || flyTarget) return;
    const center = playCameraCenter();
    driftPausedRef.current = false;
    map.easeTo({
      center: [center.lng, center.lat],
      zoom: playZoomRef.current,
      duration: 1100,
      essential: true,
    });
  }, [resetView, flyTarget]);

  useEffect(() => {
    latLinesRef.current = latLines;
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const source = map.getSource("latitude-guides") as GeoJSONSource | undefined;
      if (!source || !map.getLayer("latitude-guides-line")) {
        map.once("idle", apply);
        return;
      }
      if (latLines) source.setData(buildLatitudeGuidesGeoJSON());
      const visibility = latLines ? "visible" : "none";
      map.setLayoutProperty("latitude-guides-casing", "visibility", visibility);
      map.setLayoutProperty("latitude-guides-line", "visibility", visibility);
      latLabelMarkersRef.current.forEach((marker) => marker.remove());
      latLabelMarkersRef.current = [];
      if (!latLines) return;
      const lng = map.getCenter().lng;
      const compact = map.getCanvas().clientWidth < 430;
      latLabelMarkersRef.current = LATITUDE_GUIDES.map((guide) => {
        const el = document.createElement("div");
        el.className = "lat-guide-label";
        el.dataset.testid = `lat-guide-label-${guide.id}`;
        el.textContent = latitudeGuideLabel(guide.id, compact);
        return new Marker({ element: el, anchor: "left", ...GLOBE_MARKER_OPTIONS }).setLngLat([lng + 18, guide.lat]).addTo(map);
      });
      clampLatLabelMarkers(map, latLabelMarkersRef.current, pinMarkerRef.current);
    };
    apply();
    const onMove = () => {
      if (!latLinesRef.current || !mapRef.current) return;
      const lng = mapRef.current.getCenter().lng;
      const compact = mapRef.current.getCanvas().clientWidth < 430;
      latLabelMarkersRef.current.forEach((marker, index) => {
        const guide = LATITUDE_GUIDES[index];
        if (!guide) return;
        marker.setLngLat([lng + 18, guide.lat]);
        marker.getElement().textContent = latitudeGuideLabel(guide.id, compact);
      });
      clampLatLabelMarkers(mapRef.current, latLabelMarkersRef.current, pinMarkerRef.current);
    };
    map.on("move", onMove);
    map.on("resize", onMove);
    return () => {
      map.off("move", onMove);
      map.off("resize", onMove);
      latLabelMarkersRef.current.forEach((marker) => marker.remove());
      latLabelMarkersRef.current = [];
    };
  }, [latLines]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      const source = map.getSource(EARTH_FORCES_SOURCE_ID) as GeoJSONSource | undefined;
      if (!source || !map.getLayer("earth-forces-trench")) {
        map.once("idle", apply);
        return;
      }
      if (earthForces && !earthForcesLoadedRef.current) {
        earthForcesLoadedRef.current = true;
        void fetch("/data/earth-forces.geojson")
          .then((response) => response.json())
          .then((data: GeoJSON.FeatureCollection) => {
            source.setData(data);
          })
          .catch(() => {
            earthForcesLoadedRef.current = false;
          });
      }
      const featureId = earthForcesFocus === "all" ? null : earthForcesFeatureId;
      const states = earthForcesLayerStates({
        enabled: earthForces,
        focus: earthForcesFocus,
        featureForceType: featureId ? earthForcesFeatureType : null,
      });
      const layerTypes: Record<(typeof EARTH_FORCES_LAYER_IDS)[number], ForceType> = {
        "earth-forces-uplift-casing": "uplift",
        "earth-forces-uplift": "uplift",
        "earth-forces-cold": "cold_current",
        "earth-forces-warm": "warm_current",
        "earth-forces-trench-casing": "trench",
        "earth-forces-trench": "trench",
      };
      for (const id of EARTH_FORCES_LAYER_IDS) {
        map.setLayoutProperty(id, "visibility", states[id]);
        map.setFilter(id, earthForcesLayerFilter(layerTypes[id], featureId) as never);
      }
      const focused = Boolean(featureId);
      map.setPaintProperty("earth-forces-cold", "line-opacity", focused ? 0.98 : 0.65);
      map.setPaintProperty("earth-forces-warm", "line-opacity", focused ? 0.98 : 0.6);
      map.setPaintProperty(
        "earth-forces-cold",
        "line-width",
        focused ? ["interpolate", ["linear"], ["zoom"], 0, 3.2, 4, 4.2, 8, 5] : ["interpolate", ["linear"], ["zoom"], 0, 1.6, 4, 2.2, 8, 2.8],
      );
      map.setPaintProperty(
        "earth-forces-warm",
        "line-width",
        focused ? ["interpolate", ["linear"], ["zoom"], 0, 3.2, 4, 4.2, 8, 5] : ["interpolate", ["linear"], ["zoom"], 0, 1.6, 4, 2.2, 8, 2.8],
      );
      map.setPaintProperty("earth-forces-uplift", "line-opacity", focused ? 0.98 : 0.7);
      map.setPaintProperty(
        "earth-forces-uplift",
        "line-width",
        focused ? ["interpolate", ["linear"], ["zoom"], 0, 3.4, 4, 4.4, 8, 5.2] : ["interpolate", ["linear"], ["zoom"], 0, 2.2, 4, 3.2, 8, 4.2],
      );
    };
    apply();
  }, [earthForces, earthForcesFocus, earthForcesFeatureId, earthForcesFeatureType]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const stars = getStarfieldDataUrl();
    if (stars) root.style.setProperty("--starfield-image", `url(${stars})`);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const canvasHeight = map.getCanvas().clientHeight || 1;
    const requestedTop = Math.max(0, Math.round(topPadding));
    const requestedBottom = Math.max(0, Math.round(bottomPadding));
    const nextTop = Math.min(requestedTop, Math.max(0, canvasHeight - 120));
    const nextBottom = Math.min(
      requestedBottom,
      Math.max(0, canvasHeight - nextTop - 96),
      Math.round(canvasHeight * 0.46),
    );
    const reduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    map.setPadding({ top: nextTop, bottom: nextBottom, left: 0, right: 0 });
    if (!flyTarget) {
      map.easeTo({
        padding: { top: nextTop, bottom: nextBottom, left: 0, right: 0 },
        duration: reduced ? 0 : 280,
        essential: true,
      });
    }
  }, [bottomPadding, topPadding, flyTarget]);

  return (
    <div ref={rootRef} className={`globe-root relative ${className ?? "h-full w-full"}`}>
      <div className="globe-atmosphere" aria-hidden />
      <p className="sr-only">
        {framing === "atlas"
          ? "Field Atlas globe. Arrow keys pan the view. Plus and minus zoom. Enter opens the focused species."
          : "Guessing globe. Arrow keys pan the view. Plus and minus zoom. Enter or Space drops a pin at the center."}
      </p>
      <div ref={containerRef} className="relative z-[1] h-full w-full" />
      <div ref={kmBadgeRef} className="km-badge km-badge-float" style={{ visibility: "hidden" }}>
        {kmLabel}
      </div>
      {!hideAttribution && framing !== "home" && (
        <p
          className={`globe-attrib ${framing === "play" ? "globe-attrib-play" : ""}`}
          style={
            attribBottomPx != null
              ? ({ ["--globe-attrib-bottom"]: `${attribBottomPx}px` } as CSSProperties)
              : undefined
          }
        >
          NASA · Esri · Maxar · EOX
        </p>
      )}
      {contextLost && (
        <div className="globe-recover" role="status">
          Restoring globe…
        </div>
      )}
    </div>
  );
}
