/* Wallacea flight-mode service worker. Keep cache names in sync with src/lib/offline/caches.ts */
importScripts("/sw-range.js");
const SHELL_CACHE = "biotap-shell-v1";
const ASSETS_CACHE = "biotap-assets-v1";
const MEDIA_CACHE = "biotap-media-v1";
const TILES_CACHE = "biotap-tiles-v1";
const CACHE_NAMES = [SHELL_CACHE, ASSETS_CACHE, MEDIA_CACHE, TILES_CACHE];
const MATCH_OPTS = { ignoreSearch: false, ignoreVary: true };
const MATCH_IGNORE_SEARCH = { ignoreSearch: true, ignoreVary: true };

const SHELL_ROUTES = [
  "/",
  "/play",
  "/play/daily",
  "/play?specimen=snow-leopard",
  "/play/daily?mode=endless",
  "/play/daily?mode=birds",
  "/paths",
  "/paths/islands-life-cut-off-by-sea",
  "/paths/exam/easy",
  "/paths/exam/medium",
  "/paths/exam/hard",
  "/atlas",
  "/profile",
  "/stats",
  "/archive",
  "/groups",
  "/birds",
  "/connections",
  "/cousins",
  "/transect",
  "/transect?mode=practice",
  "/why",
  "/scan",
  "/rankings",
  "/versus",
];
const PHOTO_HOSTS = [
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "inaturalist-open-data.s3.amazonaws.com",
  "static.inaturalist.org",
];
const TILE_HOSTS = ["arcgisonline.com", "tiles.maps.eox.at"];
const MAX_OFFLINE_ZOOM = 4;

self.addEventListener("install", (event) => {
  // Activate immediately so a previous worker cannot keep intercepting the
  // Google OAuth callback while this version is still precaching.
  event.waitUntil(
    (async () => {
      await self.skipWaiting();
      await precache();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("biotap-") && !CACHE_NAMES.includes(key)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
  if (event.data === "PRECACHE") event.waitUntil(precache());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (isDocumentRequest(request) || isRscRequest(request, url)) {
    // Convex Auth finishes Google sign-in on `?code=`. The proxy exchanges that
    // code, sets httpOnly cookies, and 307s without the query. Intercepting the
    // navigation lets a 2.5s timeout or ignoreSearch cache fallback serve the
    // guest `/profile` shell and drop the session.
    if (isAuthCallbackRequest(url)) return;
    event.respondWith(isRscRequest(request, url) ? networkFirstRsc(request) : networkFirstNavigation(request));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/offline-tiles/")) {
    event.respondWith(offlineTile(request, url));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/audio/")) {
    event.respondWith(cacheFirstAudio(request));
    return;
  }

  if (url.origin === self.location.origin && isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request, cacheNameForPath(url.pathname)));
    return;
  }

  if (PHOTO_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE, true));
    return;
  }

  if (TILE_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))) {
    event.respondWith(remoteTile(request, url));
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) {
    event.respondWith(networkOnlyApi(request));
  }
});

function isDocumentRequest(request) {
  return request.mode === "navigate" || request.destination === "document";
}

function isRscRequest(request, url) {
  return request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
}

function isAuthCallbackRequest(url) {
  return url.searchParams.has("code") || url.pathname === "/api/auth" || url.pathname.startsWith("/api/auth/");
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/models/") ||
    pathname.startsWith("/cutouts/") ||
    pathname.startsWith("/offline-tiles/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/data/") ||
    pathname === "/maplibre-gl-worker.mjs" ||
    pathname === "/sw-range.js" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/offline-manifest.json" ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".webp") ||
    pathname.endsWith(".woff2")
  );
}

function cacheNameForPath(pathname) {
  if (pathname.startsWith("/offline-tiles/") || pathname.includes("arcgis") || pathname.includes("eox")) return TILES_CACHE;
  if (pathname.startsWith("/models/") || pathname.startsWith("/cutouts/") || pathname.startsWith("/audio/")) return MEDIA_CACHE;
  if (pathname.startsWith("/_next/static/") || pathname.startsWith("/icons/")) return ASSETS_CACHE;
  return ASSETS_CACHE;
}

function navigationKey(url) {
  return `${url.pathname}${url.search}`;
}

function cacheable(response) {
  return Boolean(response && response.ok && !response.redirected && response.type !== "error");
}

function extractNextStaticUrls(text) {
  const urls = new Set();
  for (const match of text.matchAll(/\/_next\/static\/[^"'\\\s>]+/g)) {
    urls.add(match[0].replace(/\\+$/, ""));
  }
  for (const match of text.matchAll(/(?:^|["'`])\/?(static\/(?:immutable\/)?(?:chunks|media|css)\/[^"'\\\s>]+)/g)) {
    urls.add(`/_next/${match[1].replace(/\\+$/, "")}`);
  }
  return [...urls];
}

async function expandNextStaticUrls(seed) {
  const seen = new Set();
  const queue = [...seed];
  while (queue.length > 0) {
    const url = queue.shift();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    if (!/\.(js|css)$/.test(url)) continue;
    try {
      const response = await fetch(url);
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

async function discoverShellAssets(shellCache) {
  const found = new Set();
  for (const route of SHELL_ROUTES) {
    const cached = await shellCache.match(route, MATCH_IGNORE_SEARCH);
    if (!cached) continue;
    const text = await cached.clone().text();
    for (const asset of extractNextStaticUrls(text)) found.add(asset);
  }
  return [...found];
}

async function precache() {
  const shell = await caches.open(SHELL_CACHE);
  await Promise.allSettled(SHELL_ROUTES.map((route) => putIfOk(shell, route)));
  await Promise.allSettled(["/manifest.webmanifest", "/maplibre-gl-worker.mjs", "/offline-manifest.json", "/sw-range.js"].map((url) => putIfOk(shell, url)));

  let manifest = null;
  try {
    const response = await fetch("/offline-manifest.json", { cache: "no-store" });
    if (response.ok) manifest = await response.json();
  } catch {
    manifest = null;
  }

  const assets = await caches.open(ASSETS_CACHE);
  const media = await caches.open(MEDIA_CACHE);
  const tiles = await caches.open(TILES_CACHE);
  const discovered = await expandNextStaticUrls(await discoverShellAssets(shell));
  await addAll(assets, [...discovered, ...((manifest && manifest.assets) || []), ...((manifest && manifest.nextStatic) || [])]);
  if (!manifest) return;
  await addAll(media, [...(manifest.models ?? []), ...(manifest.audio ?? [])]);
  await addAll(tiles, manifest.tiles ?? []);
}

async function cacheHtmlAssets(response) {
  const type = response.headers.get("content-type") || "";
  if (!type.includes("text/html")) return;
  const html = await response.text();
  const cache = await caches.open(ASSETS_CACHE);
  await addAll(cache, await expandNextStaticUrls(extractNextStaticUrls(html)));
}

async function putIfOk(cache, url) {
  const hit = await cache.match(url, MATCH_OPTS);
  if (hit) return;
  const response = await fetchWithTimeout(url, 8000, { credentials: "same-origin", redirect: "follow" });
  if (!cacheable(response)) return;
  await cache.put(url, response);
}

async function addAll(cache, urls) {
  const unique = [...new Set(urls.filter(Boolean))];
  const batchSize = 12;
  for (let i = 0; i < unique.length; i += batchSize) {
    const slice = unique.slice(i, i + batchSize);
    await Promise.allSettled(
      slice.map(async (url) => {
        const hit = await cache.match(url, MATCH_OPTS);
        if (hit) return;
        await putIfOk(cache, url);
      }),
    );
  }
}

async function matchNavigation(cache, request) {
  const url = new URL(request.url);
  const exact = navigationKey(url);
  const pathsFallback =
    url.pathname === "/paths" || url.pathname.startsWith("/paths/")
      ? (await cache.match("/paths", MATCH_IGNORE_SEARCH))
      : null;
  return (
    (await cache.match(exact, MATCH_OPTS)) ||
    (await cache.match(request.url, MATCH_OPTS)) ||
    (await cache.match(url.pathname, MATCH_OPTS)) ||
    (await cache.match(url.pathname, MATCH_IGNORE_SEARCH)) ||
    pathsFallback ||
    (await cache.match("/play", MATCH_IGNORE_SEARCH)) ||
    (await cache.match("/", MATCH_IGNORE_SEARCH))
  );
}

function navigationRedirect(response, url) {
  if (response.redirected && response.url) {
    return Response.redirect(response.url, 307);
  }
  if (url.pathname === "/stats") {
    return Response.redirect(new URL("/profile", url.origin).href, 307);
  }
  return null;
}

function navigationFetchInit(request) {
  const headers = new Headers();
  const accept = request.headers.get("Accept");
  headers.set("Accept", accept || "text/html");
  return { credentials: "same-origin", redirect: "follow", headers };
}

async function fetchNavigation(request, timeoutMs) {
  // Navigate requests are redirect:"manual". fetch(request) then returns an
  // opaque redirect (status 0) and hides the OAuth 307 plus Set-Cookie.
  // Fetching the URL with redirect:"follow" keeps the callback exchange visible
  // so we can hand the browser a real redirect instead of the guest shell.
  return fetchWithTimeout(request.url, timeoutMs, navigationFetchInit(request));
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  const url = new URL(request.url);
  if (isAuthCallbackRequest(url)) {
    const response = await fetchNavigation(request, 8000);
    return navigationRedirect(response, url) ?? response;
  }
  try {
    const response = await fetchNavigation(request, 2500);
    const redirected = navigationRedirect(response, url);
    if (redirected) return redirected;
    if (cacheable(response)) {
      cache.put(navigationKey(url), response.clone()).catch(() => undefined);
      cacheHtmlAssets(response.clone()).catch(() => undefined);
      return response;
    }
    const cached = await matchNavigation(cache, request);
    if (cached) return cached;
    return response;
  } catch {
    if (url.pathname === "/stats") {
      return Response.redirect(new URL("/profile", url.origin).href, 307);
    }
    const cached = await matchNavigation(cache, request);
    if (cached) return cached;
    return new Response("Wallacea is offline. Reconnect once to refresh the flight pack.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

function rscKey(url) {
  const copy = new URL(url.href);
  copy.searchParams.delete("_rsc");
  return `rsc:${copy.pathname}${copy.search}`;
}

async function matchRsc(cache, url) {
  const exact = rscKey(url);
  const bare = `rsc:${url.pathname}`;
  return (await cache.match(exact, MATCH_OPTS)) || (await cache.match(bare, MATCH_OPTS));
}

async function networkFirstRsc(request) {
  const cache = await caches.open(SHELL_CACHE);
  const url = new URL(request.url);
  try {
    const response = await fetchWithTimeout(request, 2500);
    if (cacheable(response)) {
      cache.put(rscKey(url), response.clone()).catch(() => undefined);
      const meaningful = [...url.searchParams.keys()].filter((key) => key !== "_rsc");
      if (meaningful.length === 0) {
        cache.put(`rsc:${url.pathname}`, response.clone()).catch(() => undefined);
      }
      return response;
    }
    const cached = await matchRsc(cache, url);
    if (cached) return cached;
    return response;
  } catch {
    const cached = await matchRsc(cache, url);
    if (cached) return cached;
    return new Response("", { status: 503, statusText: "Offline" });
  }
}

async function cacheFirstAudio(request) {
  const cache = await caches.open(MEDIA_CACHE);
  const url = new URL(request.url);
  let cached = (await cache.match(url.pathname, MATCH_OPTS)) || (await cache.match(request.url, MATCH_IGNORE_SEARCH));
  if (!cached) {
    try {
      const response = await fetch(url.pathname, { credentials: "same-origin" });
      if (response && response.ok) {
        cache.put(url.pathname, response.clone()).catch(() => undefined);
        cached = response;
      } else {
        return response;
      }
    } catch {
      const fallback = await cache.match(url.pathname, MATCH_IGNORE_SEARCH);
      if (!fallback) return new Response("", { status: 504, statusText: "Offline" });
      cached = fallback;
    }
  }
  const buffer = await cached.arrayBuffer();
  const type = self.audioContentType(url.pathname, cached.headers.get("content-type") || "audio/mpeg");
  return self.buildAudioRangeResponse(buffer, request.headers.get("Range"), type);
}

async function cacheFirst(request, cacheName, opaque) {
  const cache = await caches.open(cacheName);
  const cached = (await cache.match(request, MATCH_OPTS)) || (await cache.match(request.url, MATCH_IGNORE_SEARCH));
  if (cached) return cached;
  try {
    let response = await fetch(request);
    if ((!response || (!response.ok && response.type !== "opaque")) && opaque) {
      response = await fetch(request.url, { mode: "no-cors", credentials: "omit" });
    }
    if (response && (response.ok || (opaque && response.type === "opaque"))) {
      cache.put(request.url, response.clone()).catch(() => undefined);
    }
    return response;
  } catch {
    if (opaque) {
      try {
        const opaqueResponse = await fetch(request.url, { mode: "no-cors", credentials: "omit" });
        cache.put(request.url, opaqueResponse.clone()).catch(() => undefined);
        return opaqueResponse;
      } catch {
        // Fall through to cache lookup.
      }
    }
    const fallback = await cache.match(request.url, MATCH_IGNORE_SEARCH);
    if (fallback) return fallback;
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

function clampTile(z, x, y) {
  let zoom = Number(z);
  let tileX = Number(x);
  let tileY = Number(y);
  if (![zoom, tileX, tileY].every((value) => Number.isInteger(value) && value >= 0)) return null;
  while (zoom > MAX_OFFLINE_ZOOM) {
    zoom -= 1;
    tileX >>= 1;
    tileY >>= 1;
  }
  const limit = 2 ** zoom;
  if (tileX >= limit || tileY >= limit) return null;
  return { z: zoom, x: tileX, y: tileY };
}

function parseLocalTile(pathname) {
  const match = pathname.match(/^\/offline-tiles\/(\d+)\/(\d+)\/(\d+)\.webp$/);
  return match ? { z: Number(match[1]), x: Number(match[2]), y: Number(match[3]) } : null;
}

function parseRemoteTile(url) {
  const arcgis = url.pathname.match(/\/tile\/(\d+)\/(\d+)\/(\d+)\/?$/);
  if (arcgis) return { z: Number(arcgis[1]), y: Number(arcgis[2]), x: Number(arcgis[3]) };
  const eox = url.pathname.match(/\/g\/(\d+)\/(\d+)\/(\d+)\.jpg$/);
  if (eox) return { z: Number(eox[1]), y: Number(eox[2]), x: Number(eox[3]) };
  return null;
}

async function matchLocalTile(z, x, y) {
  const cache = await caches.open(TILES_CACHE);
  let tile = clampTile(z, x, y);
  while (tile) {
    const path = `/offline-tiles/${tile.z}/${tile.x}/${tile.y}.webp`;
    const cached = (await cache.match(path, MATCH_OPTS)) || (await cache.match(path, MATCH_IGNORE_SEARCH));
    if (cached) return cached;
    try {
      const response = await fetch(path);
      if (response.ok) {
        cache.put(path, response.clone()).catch(() => undefined);
        return response;
      }
    } catch {
      // Try a parent tile below.
    }
    if (tile.z === 0) break;
    tile = { z: tile.z - 1, x: tile.x >> 1, y: tile.y >> 1 };
  }
  return null;
}

async function offlineTile(request, url) {
  const parsed = parseLocalTile(url.pathname);
  const cache = await caches.open(TILES_CACHE);
  const cached = (await cache.match(url.pathname, MATCH_OPTS)) || (await cache.match(request, MATCH_OPTS));
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(url.pathname, response.clone()).catch(() => undefined);
      return response;
    }
  } catch {
    // Fall through to a parent Blue Marble tile.
  }
  if (parsed) {
    const fallback = await matchLocalTile(parsed.z, parsed.x, parsed.y);
    if (fallback) return fallback;
  }
  return new Response("", { status: 504, statusText: "Offline" });
}

async function remoteTile(request, url) {
  const cache = await caches.open(TILES_CACHE);
  const cached = (await cache.match(request, MATCH_OPTS)) || (await cache.match(request.url, MATCH_IGNORE_SEARCH));
  if (cached) return cached;
  try {
    let response = await fetch(request);
    if (!response || (!response.ok && response.type !== "opaque")) {
      response = await fetch(request.url, { mode: "no-cors", credentials: "omit" });
    }
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request.url, response.clone()).catch(() => undefined);
      return response;
    }
  } catch {
    try {
      const opaqueResponse = await fetch(request.url, { mode: "no-cors", credentials: "omit" });
      if (opaqueResponse && (opaqueResponse.ok || opaqueResponse.type === "opaque")) {
        cache.put(request.url, opaqueResponse.clone()).catch(() => undefined);
        return opaqueResponse;
      }
    } catch {
      // Fall through to the bundled NASA tile.
    }
  }
  const parsed = parseRemoteTile(url);
  if (parsed) {
    const fallback = await matchLocalTile(parsed.z, parsed.x, parsed.y);
    if (fallback) return fallback;
  }
  const ignore = await cache.match(request.url, MATCH_IGNORE_SEARCH);
  if (ignore) return ignore;
  return new Response("", { status: 504, statusText: "Offline" });
}

async function networkOnlyApi(request) {
  try {
    return await fetch(request);
  } catch {
    return new Response(JSON.stringify({ live: false, offline: true }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

function fetchWithTimeout(request, timeoutMs, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { ...(init || {}), signal: controller.signal }).finally(() => clearTimeout(timer));
}
