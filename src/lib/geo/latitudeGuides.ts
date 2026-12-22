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

export function readLatLinesPreference(storage?: Pick<Storage, "getItem"> | null): boolean {
  try {
    const store = storage ?? (typeof localStorage === "undefined" ? null : localStorage);
    return store?.getItem(LAT_LINES_KEY) === "1";
  } catch {
    return false;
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
