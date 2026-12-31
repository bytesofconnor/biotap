export const SHELL_CACHE = "biotap-shell-v1";
export const ASSETS_CACHE = "biotap-assets-v1";
export const MEDIA_CACHE = "biotap-media-v1";
export const TILES_CACHE = "biotap-tiles-v1";

export const FLIGHT_PACK_READY_KEY = "biotap.flightPackReadyAt";
export const FLIGHT_PACK_COUNT_KEY = "biotap.flightPackCount";

export const CACHE_NAMES = [SHELL_CACHE, ASSETS_CACHE, MEDIA_CACHE, TILES_CACHE] as const;

export const APP_ROUTES = [
  "/",
  "/play",
  "/play/daily",
  "/atlas",
  "/profile",
  "/stats",
  "/archive",
  "/groups",
  "/birds",
  "/connections",
  "/transect",
  "/cousins",
  "/why",
  "/paths",
  "/paths/islands-life-cut-off-by-sea",
  "/paths/exam/easy",
  "/paths/exam/medium",
  "/paths/exam/hard",
  "/scan",
  "/rankings",
  "/versus",
] as const;
export const PLAY_QUERY_ROUTES = [
  "/play?specimen=snow-leopard",
  "/play/daily?specimen=snow-leopard",
  "/play/daily?mode=endless",
  "/play/daily?mode=birds",
  "/birds",
  "/transect?mode=practice",
] as const;
