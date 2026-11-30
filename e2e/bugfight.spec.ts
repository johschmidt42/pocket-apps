import { expect } from "@playwright/test";
import { releaseUrl, test } from "./helpers.ts";

// CI computers have no GPU. SwiftShader gives Chromium WebGL in software.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

test.describe("bugfight", () => {
  // Each test draws a game with WebGL in software. Two games at the same time are too much for a CI computer.
  test.describe.configure({ mode: "serial" });

  test("starts a game, uses the three weapons, pauses and goes back to the title", async ({
    page,
    pageErrors,
  }) => {
    // WebGL in software is slow. On a slow CI computer, this test needs more than 30 seconds.
    test.setTimeout(180_000);
    // This test is about the controls and the weapons. One row of ants is sufficient for it, and it
    // is much less work: the 40 ants of the full wave are about 2400 objects to draw.
    // A small window too: see the bot test below.
    await page.setViewportSize({ width: 800, height: 450 });
    await page.goto(releaseUrl("bugfight.html?rows=1"));
    await expect(page.getByRole("heading", { level: 2, name: "Bugfight" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();

    // "Start" opens the setup of the next game: the location and the enemies. "Fight!" starts the game.
    await page.getByRole("button", { name: "Start" }).click();
    await expect(page.getByRole("radiogroup", { name: "Location" })).toBeVisible();
    // The garden is the first location. A click on another location paints its background at once.
    // This game is in the sunflower field, the game of the next test is in the garden.
    await expect(page.getByRole("radio", { name: "Garden" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "Pond" })).toBeVisible();
    await page.getByRole("radio", { name: "Sunflowers" }).click();
    await expect(page.getByRole("radio", { name: "Sunflowers" })).toBeChecked();
    await page.getByRole("button", { name: "Fight!" }).click();
    await expect(page.getByRole("img", { name: "Lives: 7 of 7 spots" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Bugfight" })).toHaveCount(0);
    await expect(page.getByLabel("Pollen: 0")).toBeVisible();

    // Seven starts with the "Brennglas". The space key burns: the lens gets hot.
    const heat = page.getByRole("progressbar", { name: "Lens heat" });
    await expect(heat).toHaveAttribute("aria-valuenow", "0");
    await page.keyboard.down("Space");
    await expect(heat).not.toHaveAttribute("aria-valuenow", "0", { timeout: 30_000 });
    await page.keyboard.up("Space");

    // The key 2 changes to the "Kernspucker": the drum loses stones.
    await page.keyboard.press("2");
    await expect(page.getByRole("img", { name: "Seeds: 24 of 24" })).toBeVisible();
    await page.keyboard.down("Space");
    await expect(page.getByRole("img", { name: "Seeds: 24 of 24" })).toHaveCount(0, {
      timeout: 30_000,
    });
    await page.keyboard.up("Space");

    // The key 3 changes to the gas spray. The display shows the tank, and spraying uses its pressure.
    await page.keyboard.press("3");
    const tank = page.getByRole("progressbar", { name: "Tank pressure" });
    await expect(tank).toHaveAttribute("aria-valuenow", "100");
    await page.keyboard.down("Space");
    await expect(tank).not.toHaveAttribute("aria-valuenow", "100", { timeout: 30_000 });
    await page.keyboard.up("Space");

    // Esc pauses the game: with a locked pointer, the browser ends the lock, else the game gets the key.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { level: 2, name: "Paused" })).toBeVisible();
    await page.getByRole("button", { name: "Resume" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Paused" })).toHaveCount(0);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Main menu" }).click();
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();

    // The game speaks English first. In the settings, the player can change to German, and a reload keeps it.
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Deutsch" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Einstellungen" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Einstellungen" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("the bot wins a wave, and a new game starts", async ({ page, pageErrors }) => {
    test.setTimeout(180_000);
    // A wave of one row, as in the first test. The full wave of 40 ants in software took so much of
    // the CI computer that tests of other apps, which run at the same time, were too slow and failed.
    // A unit test lets the bot win the full wave (`src/sim/play.test.ts`).
    // A small window: WebGL in software draws far fewer pixels. In CI, the game time of a picture has a limit, so
    // a slow picture slows the game. With the large window, the test needed 2 of its 2 minutes and then failed
    // on a slow day. The test checks the flow of the game, not the picture.
    await page.setViewportSize({ width: 800, height: 450 });
    await page.goto(releaseUrl("bugfight.html?bot&level=10&rows=1"));
    await page.getByRole("button", { name: "Start" }).click();
    await page.getByRole("button", { name: "Fight!" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Victory" })).toBeVisible({
      timeout: 120_000,
    });
    // The end screen has the score.
    await expect(page.getByText(/^Pollen collected: \d+$/)).toBeVisible();
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Victory" })).toHaveCount(0);
    await expect(page.getByRole("img", { name: /^Lives: \d of 7 spots$/ })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
