export type GlobeFraming = "play" | "preview" | "atlas" | "home";

export function isMobileViewport(width: number): boolean {
  return width < 640;
}

export function globeFillRatio(width: number, _height: number, framing: GlobeFraming): number {
  const mobile = isMobileViewport(width);
  if (framing === "play") return mobile ? 0.88 : 0.76;
  if (framing === "atlas") return mobile ? 0.78 : 0.86;
  if (framing === "home") return 0.9;
  return mobile ? 0.7 : 0.8;
}

export function globeDiameterPx(width: number, height: number, framing: GlobeFraming): number {
  const fill = globeFillRatio(width, height, framing);
  if (framing === "home" || framing === "preview") {
    return Math.min(width, height) * fill;
  }
  if (framing === "play" && isMobileViewport(width)) {
    return Math.min(width, height) * fill;
  }
  return height * fill;
}

// Measured MapLibre globe diameter is about 85% of worldSize / π.
const MAPLIBRE_GLOBE_RENDER_SCALE = 0.85;

export function globeZoomForSize(width: number, height: number, framing: GlobeFraming): number {
  const diameter = globeDiameterPx(width, height, framing);
  const zoom = Math.log2((diameter * Math.PI) / (512 * MAPLIBRE_GLOBE_RENDER_SCALE));
  return Math.max(0.9, Math.min(3.8, zoom));
}

export function playCameraCenter(): { lng: number; lat: number } {
  return { lng: 18, lat: 16 };
}

export function revealZoomForRange(
  playZoom: number,
  spanLng: number,
  spanLat: number,
): number {
  const span = Math.max(spanLng, spanLat);
  if (span > 90) return Math.max(playZoom - 0.08, 1.55);
  if (span > 40) return playZoom + 0.12;
  if (span > 12) return playZoom + 0.45;
  return Math.min(playZoom + 1.1, 4.4);
}

export function revealCameraCenter(lng: number, lat: number): { lng: number; lat: number } {
  const clampedLat = Math.max(-40, Math.min(32, lat * 0.42));
  return { lng, lat: clampedLat };
}
