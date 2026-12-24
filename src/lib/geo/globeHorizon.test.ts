import { describe, expect, it } from "vitest";
import {
  globeHorizonAngleDeg,
  globeHorizonCosine,
  isGlobeLocationVisible,
  lngLatToGlobeVector,
  maplibreGlobeCameraDistanceRadii,
} from "./globeHorizon";

const EQUATOR_CENTER = { lng: 0, lat: 0 };

function pointAtAngularDistance(distanceDeg: number) {
  return { lng: distanceDeg, lat: 0 };
}

describe("globe horizon visibility", () => {
  it("keeps the nadir visible and hides the antipode", () => {
    const cameraDistance = 3.2;
    expect(isGlobeLocationVisible(EQUATOR_CENTER, EQUATOR_CENTER, cameraDistance)).toBe(true);
    expect(isGlobeLocationVisible({ lng: 180, lat: 0 }, EQUATOR_CENTER, cameraDistance)).toBe(false);
    expect(isGlobeLocationVisible({ lng: 0, lat: -0.01 }, { lng: 0, lat: 0 }, cameraDistance)).toBe(true);
  });

  it("hides points past the limb and keeps points just inside the horizon", () => {
    const cameraDistance = 2;
    const horizonDeg = globeHorizonAngleDeg(cameraDistance);
    expect(horizonDeg).toBeCloseTo(60, 5);
    expect(isGlobeLocationVisible(pointAtAngularDistance(horizonDeg - 0.4), EQUATOR_CENTER, cameraDistance)).toBe(true);
    expect(isGlobeLocationVisible(pointAtAngularDistance(horizonDeg + 0.4), EQUATOR_CENTER, cameraDistance)).toBe(false);
    expect(isGlobeLocationVisible(pointAtAngularDistance(horizonDeg), EQUATOR_CENTER, cameraDistance)).toBe(true);
  });

  it("shows a smaller cap when zoomed in than when the full globe is in view", () => {
    const zoomedOut = maplibreGlobeCameraDistanceRadii({ zoom: 1.3, viewportHeight: 420, latitude: 0 });
    const zoomedIn = maplibreGlobeCameraDistanceRadii({ zoom: 4.2, viewportHeight: 420, latitude: 0 });
    expect(zoomedOut).toBeGreaterThan(zoomedIn);
    expect(zoomedIn).toBeGreaterThan(1);

    const seventyDeg = pointAtAngularDistance(70);
    expect(isGlobeLocationVisible(seventyDeg, EQUATOR_CENTER, zoomedOut)).toBe(true);
    expect(isGlobeLocationVisible(seventyDeg, EQUATOR_CENTER, zoomedIn)).toBe(false);

    const nearNadir = pointAtAngularDistance(8);
    expect(isGlobeLocationVisible(nearNadir, EQUATOR_CENTER, zoomedIn)).toBe(true);
  });

  it("treats a far camera as approaching a full hemisphere without revealing the antipode", () => {
    expect(globeHorizonCosine(80)).toBeLessThan(0.02);
    expect(globeHorizonAngleDeg(80)).toBeGreaterThan(89);
    expect(isGlobeLocationVisible({ lng: 85, lat: 0 }, EQUATOR_CENTER, 80)).toBe(true);
    expect(isGlobeLocationVisible({ lng: 180, lat: 0 }, EQUATOR_CENTER, 80)).toBe(false);
  });

  it("builds unit surface vectors for geographic coordinates", () => {
    const nadir = lngLatToGlobeVector(0, 0);
    expect(nadir[0]).toBeCloseTo(0, 6);
    expect(nadir[1]).toBeCloseTo(0, 6);
    expect(nadir[2]).toBeCloseTo(1, 6);
    const north = lngLatToGlobeVector(40, 90);
    expect(north[1]).toBeCloseTo(1, 6);
  });
});
