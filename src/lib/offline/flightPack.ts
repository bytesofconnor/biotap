import { SPECIES_CATALOG } from "@/data";
import { SPECIMEN_CUTOUTS } from "@/data/specimenCutouts";
import { SPECIMEN_MODELS } from "@/data/specimenModels";
import {
  APP_ROUTES,
  ASSETS_CACHE,
  FLIGHT_PACK_COUNT_KEY,
  FLIGHT_PACK_READY_KEY,
  MEDIA_CACHE,
  SHELL_CACHE,
  PLAY_QUERY_ROUTES,
  TILES_CACHE,
} from "@/lib/offline/caches";

export type FlightPackProgress = {
  done: number;
  total: number;
  label: string;
};

type Manifest = {
  assets?: string[];
  tiles?: string[];
  models?: string[];
  modelsAvailable?: string[];
  cutoutsAvailable?: string[];
  audio?: string[];
  photos?: string[];
  nextStatic?: string[];
};

const CONCURRENCY = 8;

function isCrossOrigin(url: string): boolean {
  try {
    return new URL(url, window.location.origin).origin !== window.location.origin;
  } catch {
    return false;
  }
}

async function cacheOne(url: string, cacheName: string): Promise<boolean> {
  const cache = await caches.open(cacheName);
  const existing = await cache.match(url, { ignoreSearch: true });
  if (existing) return true;
  try {
    const request = isCrossOrigin(url) ? new Request(url, { mode: "no-cors", credentials: "omit" }) : url;
    const response = await fetch(request);
    if (!response || response.redirected || (!response.ok && response.type !== "opaque")) return false;
    await cache.put(url, response);
    return true;
  } catch {
    return false;
  }
}

async function runPool(urls: string[], cacheName: string, onTick: (done: number) => void): Promise<number> {
  let index = 0;
  let cached = 0;
  const workers = Array.from({ length: Math.min(CONCURRENCY, urls.length) }, async () => {
    while (index < urls.length) {
      const current = urls[index];
      index += 1;
      if (current && (await cacheOne(current, cacheName))) cached += 1;
      onTick(index);
    }
  });
  await Promise.all(workers);
  return cached;
}

function extractNextStaticUrls(text: string): string[] {
  const urls = new Set<string>();
  for (const match of text.matchAll(/\/_next\/static\/[^"'\\\s>]+/g)) {
    urls.add(match[0].replace(/\\+$/, ""));
  }
  for (const match of text.matchAll(/(?:^|["'`])\/?(static\/(?:immutable\/)?(?:chunks|media|css)\/[^"'\\\s>]+)/g)) {
    urls.add(`/_next/${match[1].replace(/\\+$/, "")}`);
  }
  return [...urls];
}

async function expandNextStaticUrls(seed: string[]): Promise<string[]> {
  const seen = new Set<string>();
  const queue = [...seed];
  while (queue.length > 0) {
    const url = queue.shift();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    if (!/\.(js|css)$/.test(url)) continue;
    try {
      const response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok) continue;
      const text = await response.text();
      for (const next of extractNextStaticUrls(text)) {
        if (!seen.has(next)) queue.push(next);
      }
    } catch {
      // Keep expanding the rest of the graph.
    }
  }
  return [...seen];
}

async function discoverShellAssets(shellUrls: string[]): Promise<string[]> {
  const found = new Set<string>();
  for (const url of shellUrls) {
    try {
      const response = await fetch(url, { credentials: "same-origin" });
      if (!response.ok) continue;
      const text = await response.text();
      for (const asset of extractNextStaticUrls(text)) found.add(asset);
    } catch {
      // Keep going; the flight pack still caches whatever the manifest listed.
    }
  }
  return expandNextStaticUrls([...found]);
}

async function loadManifest(): Promise<Manifest> {
  try {
    const response = await fetch("/offline-manifest.json", { cache: "no-store" });
    if (response.ok) return (await response.json()) as Manifest;
  } catch {
    // Fall through to local catalog URLs.
  }
  return {};
}

function localFallbackUrls(): { tiles: string[]; models: string[]; cutouts: string[]; photos: string[] } {
  const tiles: string[] = [];
  for (let z = 0; z <= 4; z += 1) {
    const n = 2 ** z;
    for (let x = 0; x < n; x += 1) {
      for (let y = 0; y < n; y += 1) tiles.push(`/offline-tiles/${z}/${x}/${y}.webp`);
    }
  }
  return {
    tiles,
    models: Object.values(SPECIMEN_MODELS).map((model) => `/models/${model.file}`),
    cutouts: Object.values(SPECIMEN_CUTOUTS).map((cutout) => `/cutouts/${cutout.file}`),
    photos: SPECIES_CATALOG.map((species) => species.media.photoThumbUrl),
  };
}

export function readFlightPackState(): { readyAt: string | null; count: number } {
  if (typeof window === "undefined") return { readyAt: null, count: 0 };
  return {
    readyAt: window.localStorage.getItem(FLIGHT_PACK_READY_KEY),
    count: Number(window.localStorage.getItem(FLIGHT_PACK_COUNT_KEY) ?? "0") || 0,
  };
}

export function subscribeFlightPack(listener: () => void): () => void {
  window.addEventListener("biotap-flight-pack", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("biotap-flight-pack", listener);
    window.removeEventListener("storage", listener);
  };
}

export function readFlightPackSnapshot(): string {
  const state = readFlightPackState();
  return `${state.readyAt ?? ""}|${state.count}`;
}

export function readFlightPackServerSnapshot(): string {
  return "|0";
}

export async function downloadFlightPack(onProgress?: (progress: FlightPackProgress) => void): Promise<{ count: number }> {
  if (typeof navigator !== "undefined") {
    try {
      await navigator.storage?.persist?.();
    } catch {
      // Best-effort on iOS/Chrome.
    }
  }

  if ("serviceWorker" in navigator) {
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    registration.active?.postMessage("PRECACHE");
  }

  const manifest = await loadManifest();
  const fallback = localFallbackUrls();
  const currentPlay =
    typeof window !== "undefined" &&
    (window.location.pathname === "/play" || window.location.pathname === "/play/daily") &&
    window.location.search
      ? `${window.location.pathname}${window.location.search}`
      : null;
  const shell = [
    ...APP_ROUTES,
    ...PLAY_QUERY_ROUTES,
    ...(currentPlay ? [currentPlay] : []),
    "/manifest.webmanifest",
    "/maplibre-gl-worker.mjs",
    "/offline-manifest.json",
  ];
  const discovered = await discoverShellAssets(shell);
  const assets = [...new Set([...(manifest.assets ?? []), ...(manifest.nextStatic ?? []), ...discovered, ...shell])];
  const tiles = manifest.tiles?.length ? manifest.tiles : fallback.tiles;
  // Install precache stays small; flight pack pulls the full live roster.
  const models = [
    ...new Set([...(manifest.modelsAvailable ?? []), ...(manifest.models ?? []), ...fallback.models]),
  ];
  const cutouts = [...new Set([...(manifest.cutoutsAvailable ?? []), ...fallback.cutouts])];
  const audio = manifest.audio ?? [];
  const photos = manifest.photos?.length ? manifest.photos : fallback.photos;

  const groups: Array<{ urls: string[]; cache: string }> = [
    { urls: shell, cache: SHELL_CACHE },
    { urls: assets, cache: ASSETS_CACHE },
    { urls: [...models, ...cutouts, ...audio], cache: MEDIA_CACHE },
    { urls: tiles, cache: TILES_CACHE },
    { urls: photos, cache: MEDIA_CACHE },
  ];

  const total = groups.reduce((sum, group) => sum + group.urls.length, 0);
  let done = 0;
  let cached = 0;
  const report = (label: string) => onProgress?.({ done, total, label });
  report("Caching flight pack");

  for (const group of groups) {
    const groupCached = await runPool(group.urls, group.cache, () => {
      done = Math.min(total, done + 1);
      report("Caching flight pack");
    });
    cached += groupCached;
  }

  const readyAt = new Date().toISOString();
  window.localStorage.setItem(FLIGHT_PACK_READY_KEY, readyAt);
  window.localStorage.setItem(FLIGHT_PACK_COUNT_KEY, String(cached));
  window.dispatchEvent(new Event("biotap-flight-pack"));
  onProgress?.({ done: total, total, label: "Flight Ready" });
  return { count: cached };
}
