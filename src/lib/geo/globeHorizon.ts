const DEG_TO_RAD = Math.PI / 180;
const MAPLIBRE_TILE_SIZE = 512;
const MAPLIBRE_FOV_RADIANS = 0.6435011087932844;
const MAX_MERCATOR_LATITUDE = 85.051129;
const HORIZON_EPSILON = 1e-6;

export type GlobeLngLat = {
  lng: number;
  lat: number;
};

export type GlobeVec3 = readonly [number, number, number];

export function lngLatToGlobeVector(lng: number, lat: number): GlobeVec3 {
  const latRad = lat * DEG_TO_RAD;
  const lngRad = lng * DEG_TO_RAD;
  const cosLat = Math.cos(latRad);
  return [Math.sin(lngRad) * cosLat, Math.sin(latRad), Math.cos(lngRad) * cosLat];
}

/** Cosine of the nadir-to-horizon angle for a camera `cameraDistanceRadii` from Earth's center. */
export function globeHorizonCosine(cameraDistanceRadii: number): number {
  if (!(cameraDistanceRadii > 1)) return 1;
  return 1 / cameraDistanceRadii;
}

export function globeHorizonAngleDeg(cameraDistanceRadii: number): number {
  return (Math.acos(Math.min(1, Math.max(-1, globeHorizonCosine(cameraDistanceRadii)))) * 180) / Math.PI;
}

/**
 * True when a surface point is on the camera-facing side of the globe horizon.
 * `cameraDistanceRadii` is the camera's distance from Earth's center in Earth radii.
 */
export function isGlobeLocationVisible(
  point: GlobeLngLat,
  cameraCenter: GlobeLngLat,
  cameraDistanceRadii: number,
  epsilon = HORIZON_EPSILON,
): boolean {
  const surface = lngLatToGlobeVector(point.lng, point.lat);
  const camera = lngLatToGlobeVector(cameraCenter.lng, cameraCenter.lat);
  const alignment = surface[0] * camera[0] + surface[1] * camera[1] + surface[2] * camera[2];
  return alignment + epsilon >= globeHorizonCosine(cameraDistanceRadii);
}

export function maplibreGlobeCameraDistanceRadii(options: {
  zoom: number;
  viewportHeight: number;
  latitude?: number;
  fovRadians?: number;
  tileSize?: number;
}): number {
  const fov = options.fovRadians ?? MAPLIBRE_FOV_RADIANS;
  const tileSize = options.tileSize ?? MAPLIBRE_TILE_SIZE;
  const latitude = options.latitude ?? 0;
  const height = Math.max(1, options.viewportHeight);
  const cameraToCenterDistance = (0.5 / Math.tan(fov / 2)) * height;
  const worldSize = tileSize * 2 ** options.zoom;
  const latitudeScale = Math.cos(Math.min(Math.abs(latitude), MAX_MERCATOR_LATITUDE) * DEG_TO_RAD);
  const globeRadiusPixels = worldSize / (2 * Math.PI) / Math.max(latitudeScale, 1e-6);
  return cameraToCenterDistance / globeRadiusPixels + 1;
}
