const CACHE_VERSION = "v1";
const APP_CACHE = `orbitale-raad-${CACHE_VERSION}`;
const APP_SHELL_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.json",
  "./assets/favicon.svg",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./data/cards.json",
  "./data/planets.json",
  "./js/player.js",
  "./js/board.js",
  "./js/dice.js",
  "./js/cards.js",
  "./js/sound.js",
  "./js/storage.js",
  "./js/pwa.js",
  "./js/ui.js",
  "./js/game.js"
];

self.addEventListener("install", handleInstall);
self.addEventListener("activate", handleActivate);
self.addEventListener("fetch", handleFetch);

/**
 * Pre-caches the static app shell.
 */
function handleInstall(event) {
  event.waitUntil(cacheAppShell());
  self.skipWaiting();
}

/**
 * Removes stale caches and takes control of clients.
 */
function handleActivate(event) {
  event.waitUntil(activateServiceWorker());
}

/**
 * Routes same-origin GET requests through the cache strategy.
 */
function handleFetch(event) {
  if (!shouldHandleRequest(event.request)) {
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(handleNavigationRequest(event.request));
    return;
  }

  event.respondWith(handleAssetRequest(event.request));
}

/**
 * Adds all app shell files to the active cache.
 */
async function cacheAppShell() {
  const cache = await caches.open(APP_CACHE);

  await cache.addAll(APP_SHELL_FILES.map(createScopeUrl));
}

/**
 * Deletes any cache that is not the current app cache.
 */
async function activateServiceWorker() {
  const cacheNames = await caches.keys();

  await Promise.all(cacheNames.filter(isOldCache).map(deleteCache));
  await self.clients.claim();
}

/**
 * Returns whether a cache name belongs to an old version.
 */
function isOldCache(cacheName) {
  return cacheName !== APP_CACHE;
}

/**
 * Deletes one cache by name.
 */
function deleteCache(cacheName) {
  return caches.delete(cacheName);
}

/**
 * Returns whether a request is safe for this service worker.
 */
function shouldHandleRequest(request) {
  const requestUrl = new URL(request.url);

  return request.method === "GET" && requestUrl.origin === self.location.origin;
}

/**
 * Uses network-first for pages and falls back to cached index.
 */
async function handleNavigationRequest(request) {
  try {
    const response = await fetch(request);

    await putScopeResponseInCache("./index.html", response);
    return response;
  } catch (error) {
    return getCachedIndex();
  }
}

/**
 * Uses stale-while-revalidate for assets and data.
 */
async function handleAssetRequest(request) {
  const cachedResponse = await caches.match(request);
  const updatePromise = updateCachedAsset(request);

  if (cachedResponse) {
    updatePromise.catch(ignoreError);
    return cachedResponse;
  }

  return updatePromise;
}

/**
 * Fetches and stores one asset.
 */
async function updateCachedAsset(request) {
  try {
    const response = await fetch(request);

    await putResponseInCache(request, response);
    return response;
  } catch (error) {
    return createOfflineResponse();
  }
}

/**
 * Stores a response for its original request.
 */
async function putResponseInCache(request, response) {
  if (!response || !response.ok) {
    return;
  }

  const cache = await caches.open(APP_CACHE);

  await cache.put(request, response.clone());
}

/**
 * Stores a response under a stable scope-relative URL.
 */
async function putScopeResponseInCache(path, response) {
  if (!response || !response.ok) {
    return;
  }

  const cache = await caches.open(APP_CACHE);

  await cache.put(createScopeUrl(path), response.clone());
}

/**
 * Returns the cached index page.
 */
async function getCachedIndex() {
  const cachedIndex = await caches.match(createScopeUrl("./index.html"));

  return cachedIndex || createOfflineResponse();
}

/**
 * Creates a small offline fallback response.
 */
function createOfflineResponse() {
  return new Response("Offline cache is nog niet beschikbaar.", {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

/**
 * Ignores optional background refresh failures.
 */
function ignoreError() {
  return null;
}

/**
 * Resolves a path against the GitHub Pages-safe service worker scope.
 */
function createScopeUrl(path) {
  return new URL(path, self.registration.scope).toString();
}
