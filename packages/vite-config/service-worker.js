// The one service worker of the site (release/sw.js). It controls the launcher and all apps.
// The Chrome docs say that Chrome fires the event "beforeinstallprompt" (for the install button in
// the app header) only for a page with a service worker that handles "fetch". In a test with
// Chromium on a computer, the event also came without it. See "Apps as installable PWAs" in
// docs/decisions.md.
//
// The worker keeps a copy of each page and file of the site. An app starts from its copy at once:
// it does not wait for the web server. In the background, the worker loads the app from the web
// server and keeps it for the next start, also when the copy has an error and its code does not
// run. The page asks for the newest version and offers it (packages/core/src/app-shell/update.ts).
//
// All other requests are network first: the launcher, a reload of an app, the icons and the
// manifests. They get the copy only when there is no connection, or when the web server does not
// answer within NETWORK_TIME_LIMIT.
//
// The worker does not touch the requests to other servers (cloud storage, APIs, AI), and it never
// keeps user data. See "Apps start from the copy on the device" in docs/decisions.md.

const CACHE = "pocket-apps-v1";

/**
 * How long the worker waits for the web server (in ms) when it has a copy. After a long pause, the
 * connection of a phone can hang. Without this limit, the page stayed empty.
 */
const NETWORK_TIME_LIMIT = 3000;

/**
 * How long another request can join a download (in ms). An older download can hang. Then each new
 * try needs a connection of its own.
 */
const JOIN_LIMIT = 5000;

/**
 * The last download of each file, by the key of the copy, while it runs. The start of an app and
 * its question for the newest version share one download.
 *
 * @type {Map<string, { response: Promise<Response>, startedAt: number }>}
 */
const downloads = new Map();

/**
 * How long a copy is the newest version without a question to the web server (in ms). The page
 * reloads right after it found a new version: the worker has it already, so the reload is quick.
 */
const FRESH_LIMIT = 10_000;

/**
 * When this worker saved each copy, by the key of the copy.
 *
 * @type {Map<string, number>}
 */
const savedAt = new Map();

self.addEventListener("install", () => {
  // Without this, a new worker waits until the user closed all pages of the site. The page must
  // not reload while the worker changes: see reloadPage() in packages/core/src/app-shell/update.ts.
  void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate" && isFresh(keyOf(request))) {
    event.respondWith(findCopy(request).then((copy) => copy ?? download(request)));
    return;
  }
  const fromNetwork = download(request);
  // The worker keeps running until the new copy is saved, also when the page got the old copy.
  event.waitUntil(fromNetwork.catch(() => undefined));
  event.respondWith(answer(request, fromNetwork));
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
 * True if this worker saved the copy a moment ago.
 *
 * @param {string} key
 */
function isFresh(key) {
  const time = savedAt.get(key);
  return time !== undefined && Date.now() - time < FRESH_LIMIT;
}

/**
 * The copy of a file, or `undefined`.
 *
 * @param {Request} request
 * @returns {Promise<Response | undefined>}
 */
async function findCopy(request) {
  const cache = await caches.open(CACHE);
  return cache.match(keyOf(request));
}

/**
 * True for the start of an app. Not for a reload: the user, or the update of the app, wants the
 * newest version. Not for the launcher: its cards show the versions of all apps.
 *
 * @param {Request} request
 */
function isAppStart(request) {
  return (
    request.mode === "navigate" &&
    request.cache !== "no-cache" &&
    request.cache !== "reload" &&
    !/\/(index\.html)?$/.test(new URL(request.url).pathname)
  );
}

/**
 * The file from the web server. The question of the page for the newest version joins a download
 * that just started. The start or the reload of a page always starts its own download. Each caller
 * gets its own response, because a body can be read only once.
 *
 * @param {Request} request
 * @returns {Promise<Response>}
 */
async function download(request) {
  const key = keyOf(request);
  const running = downloads.get(key);
  if (
    request.mode !== "navigate" &&
    running !== undefined &&
    Date.now() - running.startedAt < JOIN_LIMIT
  ) {
    return (await running.response).clone();
  }
  // "no-cache": ask the web server, also when the HTTP cache of the browser has a copy. If another
  // download of the file still runs, it can hang. With "no-cache", Chrome then waits 20 s for it.
  const cacheMode = running === undefined ? "no-cache" : "no-store";
  const own = { response: loadAndKeep(request, cacheMode), startedAt: Date.now() };
  downloads.set(key, own);
  try {
    return (await own.response).clone();
  } finally {
    // A newer download of the same file can have the place in the map.
    if (downloads.get(key) === own) downloads.delete(key);
  }
}

/**
 * Loads the file from the web server and keeps a copy.
 *
 * @param {Request} request
 * @param {RequestCache} cacheMode
 * @returns {Promise<Response>}
 */
async function loadAndKeep(request, cacheMode) {
  // Not fetch(request): a download with the request of the page ends with that request. The page
  // already has its copy then, and Chrome stops the download before the new copy is saved.
  const response = await fetch(request.url, { cache: cacheMode, redirect: request.redirect });
  if (response.ok && !response.redirected) {
    const cache = await caches.open(CACHE);
    const key = keyOf(request);
    try {
      await cache.put(key, response.clone());
      savedAt.set(key, Date.now());
    } catch {
      // A full storage must not stop the page. Then the next offline start has no copy.
    }
  }
  return response;
}

/**
 * The answer for the page. `fromNetwork` ends only when the whole file is loaded and saved: a slow
 * download of a large app also gives the copy.
 *
 * @param {Request} request
 * @param {Promise<Response>} fromNetwork
 * @returns {Promise<Response>}
 */
async function answer(request, fromNetwork) {
  // The page asks for the newest version. The copy would be a wrong answer.
  if (request.mode !== "navigate" && request.cache === "no-cache") return fromNetwork;
  const copy = await findCopy(request);
  if (copy === undefined) return fromNetwork;
  if (isAppStart(request)) return copy;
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
