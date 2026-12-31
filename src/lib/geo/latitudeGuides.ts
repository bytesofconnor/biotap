export type LatitudeGuideId = "equator" | "cancer" | "capricorn" | "arctic" | "antarctic";
export type LatitudeGuideKind = "equator" | "tropic" | "polar";

export type LatitudeGuide = {
  id: LatitudeGuideId;
  lat: number;
  kind: LatitudeGuideKind;
};

export const LATITUDE_GUIDES: LatitudeGuide[] = [
  { id: "equator", lat: 0, kind: "equator" },
  { id: "cancer", lat: 23.5, kind: "tropic" },
  { id: "capricorn", lat: -23.5, kind: "tropic" },
  { id: "arctic", lat: 66.5, kind: "polar" },
  { id: "antarctic", lat: -66.5, kind: "polar" },
];

export const LAT_LINES_KEY = "biotap.latLines";

export type LatitudeGuideCollection = {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    properties: { id: string; kind: string; lat: number };
    geometry: { type: "LineString"; coordinates: number[][] };
  }>;
};

export function buildLatitudeGuidesGeoJSON(stepDeg = 2): LatitudeGuideCollection {
  return {
    type: "FeatureCollection",
    features: LATITUDE_GUIDES.map((guide) => {
      const coordinates: number[][] = [];
      for (let lng = -180; lng <= 180; lng += stepDeg) {
        coordinates.push([lng, guide.lat]);
      }
      return {
        type: "Feature",
        properties: { id: guide.id, kind: guide.kind, lat: guide.lat },
        geometry: { type: "LineString", coordinates },
      };
    }),
  };
}

export const LATITUDE_GUIDE_LABELS: Record<LatitudeGuideId, string> = {
  equator: "0° Equator",
  cancer: "23.5° Tropic of Cancer",
  capricorn: "23.5° Tropic of Capricorn",
  arctic: "66.5° Arctic Circle",
  antarctic: "66.5° Antarctic Circle",
};

export const LATITUDE_GUIDE_LABELS_COMPACT: Record<LatitudeGuideId, string> = {
  equator: "Equator",
  cancer: "Tropic of Cancer",
  capricorn: "Tropic of Capricorn",
  arctic: "Arctic Circle",
  antarctic: "Antarctic Circle",
};

export function latitudeGuideLabel(id: LatitudeGuideId, compact: boolean): string {
  return compact ? LATITUDE_GUIDE_LABELS_COMPACT[id] : LATITUDE_GUIDE_LABELS[id];
}

export function clampLatitudeLabelOffsetX(input: {
  labelLeft: number;
  labelRight: number;
  boundLeft: number;
  boundRight: number;
  pad?: number;
}): number {
  const pad = input.pad ?? 8;
  const minLeft = input.boundLeft + pad;
  const maxRight = input.boundRight - pad;
  if (input.labelRight > maxRight) return maxRight - input.labelRight;
  if (input.labelLeft < minLeft) return minLeft - input.labelLeft;
  return 0;
}

export type ScreenRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export function screenRectsOverlap(a: ScreenRect, b: ScreenRect, pad = 8): boolean {
  return !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
}

/** Prefer sliding the label above or below the pin; hide it when neither slot stays on-canvas. */
export function latitudeLabelPinAvoidance(input: {
  label: ScreenRect;
  pin: ScreenRect;
  boundTop: number;
  boundBottom: number;
  gap?: number;
}): { hide: boolean; dy: number } {
  if (!screenRectsOverlap(input.label, input.pin)) return { hide: false, dy: 0 };
  const gap = input.gap ?? 8;
  const height = input.label.bottom - input.label.top;
  const aboveDy = input.pin.top - gap - input.label.bottom;
  const belowDy = input.pin.bottom + gap - input.label.top;
  const aboveTop = input.label.top + aboveDy;
  const belowBottom = input.label.bottom + belowDy;
  if (aboveTop >= input.boundTop + 4) return { hide: false, dy: aboveDy };
  if (belowBottom <= input.boundBottom - 4) return { hide: false, dy: belowDy };
  if (height > 0 && input.pin.top - input.boundTop > input.boundBottom - input.pin.bottom) {
    return { hide: false, dy: aboveDy };
  }
  return { hide: true, dy: 0 };
}

export function readLatLinesPreference(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    const raw = store?.getItem(LAT_LINES_KEY);
    if (raw === "0") return false;
    if (raw === "1") return true;
    return true;
  } catch {
    return true;
  }
}

export function writeLatLinesPreference(on: boolean, storage?: Pick<Storage, "setItem"> | null): void {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    store?.setItem(LAT_LINES_KEY, on ? "1" : "0");
    if (typeof window !== "undefined") window.dispatchEvent(new Event("biotap-latlines"));
  } catch {
    // Ignore quota or private-mode failures.
  }
}

export function subscribeLatLines(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("biotap-latlines", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("biotap-latlines", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}
