// The one service worker of the site (release/sw.js). It controls the launcher and all apps.
// The Chrome docs say that Chrome fires the event "beforeinstallprompt" (for the install button in
// the app header) only for a page with a service worker that handles "fetch". In a test with
// Chromium on a computer, the event also came without it. See "Apps as installable PWAs" in
// docs/decisions.md.
//
// Network first: each page and file of the site comes from the web server, and the worker keeps a
// copy. The worker gives the copy when there is no connection, or when the web server does not
// answer within NETWORK_TIME_LIMIT. Thus the user gets the newest version, and an app also starts
// offline or on a bad connection. The worker does not touch the requests to other servers (cloud
// storage, APIs, AI), and it never keeps user data. See "The service worker waits at most 3 s for
// the web server" in docs/decisions.md.

const CACHE = "pocket-apps-v1";

/**
 * How long the worker waits for the web server (in ms) when it has a copy. After a long pause, the
 * connection of a phone can hang. Without this limit, the start screen of an installed app stayed.
 */
const NETWORK_TIME_LIMIT = 3000;

self.addEventListener("install", () => {
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  const fromNetwork = loadAndKeep(request);
  // The worker keeps running until the new copy is saved, also when the page got the old copy.
  event.waitUntil(fromNetwork.catch(() => undefined));
  event.respondWith(networkFirst(request, fromNetwork));
});

/**
 * The key of the copy: the address without query and hash (for example the login code).
 *
 * @param {Request} request
 */
function keyOf(request) {
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  return url.href;
}

/**
 * Loads the file from the web server and keeps a copy.
 *
 * @param {Request} request
 * @returns {Promise<Response>}
 */
async function loadAndKeep(request) {
  // "no-cache": ask the web server, also when the HTTP cache of the browser has a copy.
  const response = await fetch(request, { cache: "no-cache" });
  if (response.ok && !response.redirected) {
    const cache = await caches.open(CACHE);
    // A full storage must not stop the page. Then the next offline start has no copy.
    await cache.put(keyOf(request), response.clone()).catch(() => undefined);
  }
  return response;
}

/**
 * The answer from the web server. The copy if the web server fails or is too slow. `fromNetwork`
 * ends only when the whole file is loaded: a slow download of a large app also gives the copy.
 *
 * @param {Request} request
 * @param {Promise<Response>} fromNetwork
 * @returns {Promise<Response>}
 */
async function networkFirst(request, fromNetwork) {
  const cache = await caches.open(CACHE);
  const copy = await cache.match(keyOf(request));
  if (copy === undefined) return fromNetwork;
  /** @type {Promise<undefined>} */
  const tooLate = new Promise((resolve) => {
    setTimeout(resolve, NETWORK_TIME_LIMIT);
  });
  try {
    return (await Promise.race([fromNetwork, tooLate])) ?? copy;
  } catch {
    return copy;
  }
}
