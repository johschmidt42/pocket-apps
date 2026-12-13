import { expect, type Page } from "@playwright/test";
import {
  dataFileText,
  listApps,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
  writeDataFile,
} from "./helpers.ts";

// An app starts from its copy on the device. It loads the newest version in the background and
// offers it. See "Apps start from the copy on the device" in docs/decisions.md.
// These tests change the copy, not the web server: with `route()`, Playwright turns the cache of
// the browser off. Then each start looks like a reload for the service worker.

const app = listApps().find((candidate) => candidate.name === "app-ideen");
if (!app) throw new Error("App app-ideen is missing.");
const NEWEST = `Version ${app.version}`;
const IDEAS_PAGE = releaseUrl("app-ideen.html");
const IDEAS_FILE = "app-ideen/app-ideen.json";
const OLD = "Version 0.1";
const header = (page: Page) => page.getByRole("banner");
const updateButton = (page: Page) =>
  page.getByRole("button", { name: `Update auf ${app.version}`, exact: true });

/**
 * Acts like a visit long ago: the service worker has a copy with the version 0.1. `broken`: the
 * code of the copy does not run. Ends on an empty page.
 */
async function visitLongAgo(page: Page, { broken = false } = {}) {
  await page.goto(IDEAS_PAGE);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.reload();
  await expect(header(page)).toContainText(NEWEST);
  // This visit also loads the newest version. It must not replace the old copy.
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (isBroken) => {
    const response = await caches.match(location.href);
    const html = (await response?.text()) ?? "";
    const version = /pocket-app-version" content="([\d.]+)"/.exec(html)?.[1] ?? "";
    const old = html
      .replace(`pocket-app-version" content="${version}"`, 'pocket-app-version" content="0.1"')
      .replace(`version:\`${version}\``, "version:`0.1`")
      .replace(
        '<script type="module" crossorigin>',
        isBroken ? "$&throw new Error('broken');" : "$&",
      );
    const cache = await caches.open("pocket-apps-v1");
    await cache.put(
      location.href,
      new Response(old, { headers: { "content-type": "text/html; charset=utf-8" } }),
    );
  }, broken);
  await page.goto("about:blank");
  // After a pause, the browser stops the worker. Then it does not know that it just saved a copy.
  const cdp = await page.context().newCDPSession(page);
  const stopped = new Promise<void>((resolve) => {
    cdp.on("ServiceWorker.workerVersionUpdated", ({ versions }) => {
      if (versions.some((version) => version.runningStatus === "stopped")) resolve();
    });
  });
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.stopAllWorkers");
  await stopped;
  await cdp.detach();
}

test("starts from the copy, offers the new version and loads it on a click", async ({ page }) => {
  await visitLongAgo(page);

  await page.goto(IDEAS_PAGE);
  await expect(header(page)).toContainText(OLD);
  await updateButton(page).click();

  await expect(header(page)).toContainText(NEWEST);
  await expect(updateButton(page)).toHaveCount(0);
});

test("a reload gives the newest version", async ({ page }) => {
  await visitLongAgo(page);
  await page.goto(IDEAS_PAGE);
  await expect(header(page)).toContainText(OLD);

  await page.reload();

  await expect(header(page)).toContainText(NEWEST);
});

test("the next start has the new version without a click", async ({ page }) => {
  await visitLongAgo(page);
  await page.goto(IDEAS_PAGE);
  // The button shows when the new copy is saved.
  await expect(updateButton(page)).toBeVisible();

  await page.goto("about:blank");
  await page.goto(IDEAS_PAGE);

  await expect(header(page)).toContainText(NEWEST);
});

test("the update button fits into a narrow window", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await visitLongAgo(page);

  await page.goto(IDEAS_PAGE);

  await expect(updateButton(page)).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a broken copy goes away: the next start has the repaired version", async ({ page }) => {
  await visitLongAgo(page, { broken: true });

  // The code of the page does not run, but the service worker loads the repaired file. The HTTP
  // cache does not know the address with "?neu": thus the web server sends the whole file.
  await page.goto(`${IDEAS_PAGE}?neu`);
  await expect(header(page)).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(async () => (await caches.match(location.pathname))?.text()))
    .not.toContain("throw new Error('broken')");
  await page.goto("about:blank");
  await page.goto(IDEAS_PAGE);

  await expect(header(page)).toContainText(NEWEST);
});

test("loads the new version by itself for a newer data file, but only once", async ({ page }) => {
  await withDataFolder(page);
  await page.goto(IDEAS_PAGE);
  await page.getByRole("button", { name: "Ordner wählen …" }).click();
  await expect(page.getByLabel("Titel")).toBeVisible();
  const newer = dataFileText("app-ideen", 99, { ideas: [] });
  await writeDataFile(page, IDEAS_FILE, newer);
  await visitLongAgo(page);

  await page.goto(IDEAS_PAGE, { waitUntil: "commit" });

  // The newest version cannot read this file either. It shows the error and does not loop.
  await expect(header(page)).toContainText(NEWEST);
  await expect(page.getByRole("alert")).toContainText("neueren App-Version");
  await expect(header(page)).toContainText(NEWEST);
  expect(await readDataFile(page, IDEAS_FILE)).toBe(newer);
});

test("converts an old file in a local folder and tells it", async ({ page }) => {
  await withDataFolder(page);
  await page.goto(releaseUrl("trainingsbuch.html"));
  const old = dataFileText("trainingsbuch", 1, { workouts: [], results: [], units: "metric" });
  await writeDataFile(page, "trainingsbuch/trainingsbuch.json", old);

  await page.getByRole("button", { name: "Ordner wählen …" }).click();

  await expect(page.getByText(/Deine Daten passen jetzt zur neuen Version/)).toBeVisible();
  await expect(page.getByText("Gespeichert", { exact: true })).toBeVisible();
  expect(await readDataFile(page, "trainingsbuch/trainingsbuch.backup-v1.json")).toBe(old);
});
