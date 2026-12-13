// Finds a new version of the app while it runs. An app starts from the copy on the device, so it
// can be older than the version on the web server (see packages/vite-config/service-worker.js).
// The page asks the web server for its own file. The service worker keeps the new file, and the
// app header offers a reload. See "Apps start from the copy on the device" in docs/decisions.md.
import { useSyncExternalStore } from "react";

/** The version of an app file. The build writes it at the start of <head>. */
const VERSION_TAG = /<meta name="pocket-app-version" content="(\d+\.\d+)"/;
/** An installed app can stay open for days. It asks again when the user comes back to it. */
const CHECK_INTERVAL_MS = 60 * 60 * 1000;
/**
 * The end of the wait for the web server. The service worker answers only when it has the whole
 * file, and the largest app has some MB.
 */
const DOWNLOAD_LIMIT_MS = 60_000;
/** The end of the wait for a new service worker before a reload. */
const WORKER_LIMIT_MS = 5000;
/** The page and the version of the last automatic reload. It stops a loop of reloads. */
const TRIED_KEY = "pocket-apps-update";

let newVersion: string | null = null;
let lastCheck: number | null = null;
let listening = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True if version `a` ("10.2") is newer than version `b` ("9.4"). */
function isNewer(a: string, b: string): boolean {
  const [majorA = 0, minorA = 0] = a.split(".").map(Number);
  const [majorB = 0, minorB = 0] = b.split(".").map(Number);
  return majorA === majorB ? minorA > minorB : majorA > majorB;
}

/** The version of the page that runs now. `null` in a unit test: there is no app file. */
function runningVersion(): string | null {
  return document.querySelector('meta[name="pocket-app-version"]')?.getAttribute("content") ?? null;
}

/** The address of the app file: the address of the page, without query and hash. */
function appAddress(): string {
  const address = new URL(window.location.href);
  address.search = "";
  address.hash = "";
  return address.href;
}

/** The version in the app file on the web server. Reads only the start of the file. */
async function versionOnServer(): Promise<string | null> {
  // "no-cache" also tells the service worker not to answer with its copy.
  const response = await fetch(appAddress(), {
    cache: "no-cache",
    signal: AbortSignal.timeout(DOWNLOAD_LIMIT_MS),
  });
  const reader = response.ok ? response.body?.getReader() : undefined;
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    text += decoder.decode(value, { stream: true });
    const version = VERSION_TAG.exec(text)?.[1];
    if (version === undefined && !done && !text.includes("<script")) continue;
    // The rest of the file is not necessary. The service worker has it already.
    void reader.cancel();
    return version ?? null;
  }
}

/**
 * The version on the web server if it is newer than this page, else `null`. Also `null` without a
 * service worker: then the page came from the web server, not from a copy. It throws without a
 * connection.
 */
async function findNewVersion(): Promise<string | null> {
  const running = runningVersion();
  // Not in all browsers, and not on a page without https.
  const worker = "serviceWorker" in navigator ? navigator.serviceWorker.controller : null;
  if (running === null || worker === null) return null;
  const version = await versionOnServer();
  return version !== null && isNewer(version, running) ? version : null;
}

async function check(): Promise<void> {
  if (lastCheck !== null && Date.now() - lastCheck < CHECK_INTERVAL_MS) return;
  const before = lastCheck;
  lastCheck = Date.now();
  try {
    newVersion = await findNewVersion();
    for (const listener of listeners) listener();
  } catch {
    // No connection. The next visit of the page checks again.
    lastCheck = before;
  }
}

/**
 * Looks for a new version now, and later each time the user comes back to the app (at most once
 * per hour). `mountApp` calls it. A second call does nothing.
 */
export function listenForUpdate(): void {
  if (listening) return;
  listening = true;
  void check();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void check();
  });
}

/** The new version that a reload gives, for example "8.1". `null` if this page is the newest. */
export function useNewVersion(): string | null {
  return useSyncExternalStore(subscribe, () => newVersion);
}

/** Ends when no new service worker starts. A new app version can come with a new worker. */
async function workerIsSettled(): Promise<void> {
  const registration = await navigator.serviceWorker.ready;
  await registration.update();
  const next = registration.installing ?? registration.waiting;
  if (next === null) return;
  await new Promise<void>((resolve) => {
    next.addEventListener("statechange", () => {
      if (next.state === "activated") resolve();
    });
  });
}

/**
 * Reloads the page to get the new version. First it waits for a new service worker: when the
 * worker changes during a reload, Chrome loses the request and the page hangs (seen in Chromium,
 * 2026-12-13).
 */
export async function reloadPage(): Promise<void> {
  await Promise.race([
    workerIsSettled().catch(() => undefined),
    new Promise((resolve) => {
      setTimeout(resolve, WORKER_LIMIT_MS);
    }),
  ]);
  location.reload();
}

/**
 * Loads the newest version when this page cannot read the data file, because a newer version wrote
 * it. True: the page reloads now. False: there is no newer version, there is no connection,
 * or a reload for this version did not help. `again`: the user asks for it, so it tries once more.
 */
export async function updateNow({ again }: { again: boolean }): Promise<boolean> {
  const version = await findNewVersion().catch(() => null);
  if (version === null) return false;
  // All apps of the site share the storage of the tab.
  const tried = `${appAddress()} ${version}`;
  if (!again && sessionStorage.getItem(TRIED_KEY) === tried) return false;
  sessionStorage.setItem(TRIED_KEY, tried);
  await reloadPage();
  return true;
}
