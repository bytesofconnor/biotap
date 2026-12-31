import { describe, expect, it } from "vitest";
import {
  LATITUDE_GUIDES,
  buildLatitudeGuidesGeoJSON,
  clampLatitudeLabelOffsetX,
  latitudeGuideLabel,
  latitudeLabelPinAvoidance,
  screenRectsOverlap,
  readLatLinesPreference,
  writeLatLinesPreference,
} from "./latitudeGuides";

describe("latitude guides", () => {
  it("T17-1 returns five named LineString features", () => {
    const collection = buildLatitudeGuidesGeoJSON();
    expect(collection.features).toHaveLength(5);
    expect(collection.features.map((feature) => feature.properties.id)).toEqual([
      "equator",
      "cancer",
      "capricorn",
      "arctic",
      "antarctic",
    ]);
    expect(collection.features.every((feature) => feature.geometry.type === "LineString")).toBe(true);
  });

  it("T17-2 keeps every vertex on the guide latitude", () => {
    const collection = buildLatitudeGuidesGeoJSON();
    for (const feature of collection.features) {
      for (const coord of feature.geometry.coordinates) {
        expect(coord[1]).toBe(feature.properties.lat);
        expect(coord[0]).toBeGreaterThanOrEqual(-180);
        expect(coord[0]).toBeLessThanOrEqual(180);
      }
    }
  });

  it("T17-3 densifies each parallel every 2 degrees", () => {
    const collection = buildLatitudeGuidesGeoJSON(2);
    for (const feature of collection.features) {
      const coords = feature.geometry.coordinates;
      expect(coords).toHaveLength(181);
      expect(coords[0]?.[0]).toBe(-180);
      expect(coords[coords.length - 1]?.[0]).toBe(180);
      for (let i = 1; i < coords.length; i++) {
        expect((coords[i]?.[0] ?? 0) - (coords[i - 1]?.[0] ?? 0)).toBeLessThanOrEqual(2);
        expect((coords[i]?.[0] ?? 0) > (coords[i - 1]?.[0] ?? 0)).toBe(true);
      }
    }
  });

  it("T17-4 stores the correct kind on each guide", () => {
    expect(LATITUDE_GUIDES.map((guide) => guide.kind)).toEqual(["equator", "tropic", "tropic", "polar", "polar"]);
    const collection = buildLatitudeGuidesGeoJSON();
    expect(collection.features.map((feature) => feature.properties.kind)).toEqual([
      "equator",
      "tropic",
      "tropic",
      "polar",
      "polar",
    ]);
  });

  it("keeps compact tropic labels short enough for a 360px globe card", () => {
    expect(latitudeGuideLabel("capricorn", false)).toBe("23.5° Tropic of Capricorn");
    expect(latitudeGuideLabel("capricorn", true)).toBe("Tropic of Capricorn");
    expect(latitudeGuideLabel("cancer", true)).toBe("Tropic of Cancer");
  });

  it("shifts a clipped latitude pill back inside the globe card", () => {
    expect(
      clampLatitudeLabelOffsetX({
        labelLeft: 250,
        labelRight: 402,
        boundLeft: 16,
        boundRight: 374,
      }),
    ).toBe(-36);
    expect(
      clampLatitudeLabelOffsetX({
        labelLeft: 40,
        labelRight: 160,
        boundLeft: 16,
        boundRight: 374,
      }),
    ).toBe(0);
  });

  it("hides or offsets a latitude label that collides with the guess pin", () => {
    expect(
      screenRectsOverlap(
        { left: 220, right: 300, top: 108, bottom: 130 },
        { left: 240, right: 256, top: 107, bottom: 123 },
      ),
    ).toBe(true);
    expect(
      latitudeLabelPinAvoidance({
        label: { left: 220, right: 300, top: 108, bottom: 130 },
        pin: { left: 240, right: 256, top: 107, bottom: 123 },
        boundTop: 56,
        boundBottom: 700,
      }),
    ).toEqual({ hide: false, dy: 107 - 8 - 130 });
    expect(
      latitudeLabelPinAvoidance({
        label: { left: 40, right: 120, top: 200, bottom: 222 },
        pin: { left: 240, right: 256, top: 107, bottom: 123 },
        boundTop: 56,
        boundBottom: 700,
      }),
    ).toEqual({ hide: false, dy: 0 });
  });

  it("T17-5 persists the latitude-lines preference", () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
    };
    expect(readLatLinesPreference(storage)).toBe(true);
    writeLatLinesPreference(true, storage);
    expect(readLatLinesPreference(storage)).toBe(true);
    writeLatLinesPreference(false, storage);
    expect(readLatLinesPreference(storage)).toBe(false);
  });
});
