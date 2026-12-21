import { expect, type Page } from "@playwright/test";
import {
  dataFileText,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
  writeDataFile,
} from "./helpers.ts";

/** The data file of Bugfight in the data folder. */
const FILE = "bugfight/bugfight.json";

/** The data of a save game of schema version 2 (Bugfight 30.0): a setup with the cave, and some records. */
const V2_DATA = {
  setup: {
    round: {
      fight: "waves",
      boss: "bigcaterpillar",
      waves: [["ants"], [], [], [], []],
      settings: { amount: "normal", toughness: "normal", pollen: "normal", upgrades: "normal" },
    },
    scene: "cave",
    primary: "seeds",
    special: "rocket",
    sevenColor: "red",
  },
  records: { games: 3, wins: 1, bestPollen: 80 },
};

/**
 * The data in the data file of Bugfight, or `undefined` while there is none. The game can write the file while the
 * test reads it: a test that reads an empty or a half file then got "Unexpected end of JSON input" (CI, 40.2). A
 * poll with this function tries again.
 */
async function savedData(
  page: Page,
): Promise<{ setup: { scene: string }; sound: { music: number } } | undefined> {
  const text = await readDataFile(page, FILE);
  if (text === null) return undefined;
  try {
    return (JSON.parse(text) as { data: { setup: { scene: string }; sound: { music: number } } })
      .data;
  } catch {
    return undefined;
  }
}

// CI computers have no GPU. SwiftShader gives Chromium WebGL in software.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

test.describe("bugfight", () => {
  // Each test draws a game with WebGL in software. Two games at the same time are too much for a CI computer.
  test.describe.configure({ mode: "serial" });

  test("shows only the game as an installed app, and closes it", async ({ page, context }) => {
    await context.addInitScript(() => {
      // Acts like the window of an installed app.
      const real = window.matchMedia.bind(window);
      window.matchMedia = (query) =>
        real(query === "(display-mode: standalone)" ? "(min-width: 1px)" : query);
    });
    // Chrome closes the window of an installed app, and a window that a page opened, but not a tab with a history.
    await page.goto(releaseUrl("index.html"));
    const opened = context.waitForEvent("page");
    await page.evaluate((url) => {
      window.open(url);
    }, releaseUrl("bugfight.html"));
    const game = await opened;
    const exit = game.getByRole("button", { name: "Exit" });
    await expect(exit).toBeVisible({ timeout: 30_000 });
    await expect(game.getByRole("button", { name: "Dunkles Design" })).toHaveCount(0);
    // The first tag with this name counts.
    const color = game.locator('meta[name="theme-color"]').first();
    await expect(color).toHaveAttribute("content", "#0c0a09");
    // The game starts at the top edge of the window.
    expect((await game.getByRole("main").boundingBox())?.y).toBe(0);

    const closed = game.waitForEvent("close");
    // The window can close before Playwright sees the end of the click. Then the click fails, but the window is closed.
    await exit.click().catch(() => undefined);
    await closed;
  });

  test("saves the setup in the data folder from the settings, and shows it again after a reload", async ({
    page,
    pageErrors,
  }) => {
    // The game starts three times (at the start, after the choice of the folder, after the reload). Each start paints
    // the scene and draws with WebGL in software on a CI computer: a small window, and time for all three.
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 800, height: 450 });
    await withDataFolder(page);
    await page.goto(releaseUrl("bugfight.html"));
    // Without a folder, the game plays: no card above the field asks for the storage.
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("tab", { name: "Save game" }).click();
    await expect(page.getByText("Not saved. Choose where your data lives.")).toBeVisible();
    await page.getByRole("button", { name: "Choose storage" }).click();
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    // With the folder, the game starts again. The choice of the location goes into the data file.
    await page.getByRole("button", { name: "Free Play" }).click();
    await page.getByRole("radio", { name: "Cave" }).click();
    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    await expect.poll(async () => (await savedData(page))?.setup.scene).toBe("cave");

    // The volume of the music goes into the data file too.
    await page.getByRole("button", { name: "← Back" }).click();
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("tab", { name: "Sound" }).click();
    // Each press of an arrow key is a step of 5 %.
    const music = page.getByRole("slider", { name: "Music volume" });
    for (let step = 0; step < 10; step++) await music.press("ArrowLeft");
    await expect.poll(async () => (await savedData(page))?.sound.music).toBe(0.5);

    await page.reload();
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("tab", { name: "Sound" }).click();
    await expect(page.getByRole("slider", { name: "Music volume" })).toHaveAttribute(
      "aria-valuetext",
      "50 %",
    );
    await page.getByRole("button", { name: "← Back" }).click();
    await page.getByRole("button", { name: "Free Play" }).click();
    await expect(page.getByRole("radio", { name: "Cave" })).toBeChecked();
    expect(pageErrors).toEqual([]);
  });

  test("reads a save game of version 30.0, and the map shows the progress of the campaign in the data file", async ({
    page,
    pageErrors,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 800, height: 450 });
    await withDataFolder(page);
    await page.goto(releaseUrl("bugfight.html"));
    await writeDataFile(page, FILE, dataFileText("bugfight", 2, V2_DATA));
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("tab", { name: "Save game" }).click();
    await page.getByRole("button", { name: "Choose storage" }).click();
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    // The old setup stays, and the campaign starts at its first level.
    await page.getByRole("button", { name: "Free Play" }).click();
    await expect(page.getByRole("radio", { name: "Cave" })).toBeChecked();
    await page.getByRole("button", { name: "← Back" }).click();
    await page.getByRole("button", { name: "Campaign" }).click();
    await expect(page.getByRole("radio", { name: "Level 1: First Wings" })).toBeChecked();
    await expect(page.getByLabel("Pollen: 0")).toBeVisible();

    // A save game with a won level: the map shows the next level and the pollen of Seven.
    await writeDataFile(
      page,
      FILE,
      dataFileText("bugfight", 3, {
        ...V2_DATA,
        campaign: { cleared: ["first-wings"], pollen: 30 },
      }),
    );
    await page.reload();
    await page.getByRole("button", { name: "Campaign" }).click();
    await expect(page.getByRole("radio", { name: "Level 2: The Toolbox" })).toBeChecked();
    await expect(page.getByLabel("Pollen: 30")).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("starts a game, uses the burning glass and the gas, pauses and goes back to the title", async ({
    page,
    pageErrors,
  }) => {
    // WebGL in software is slow. On a slow CI computer, this test needs more than 30 seconds.
    test.setTimeout(180_000);
    // This test is about the controls and the weapons. One row of ants is sufficient for it, and it
    // is much less work: the 40 ants of the full wave are about 2400 objects to draw.
    // A small window too: see the bot test below.
    await page.setViewportSize({ width: 800, height: 450 });
    // The free play has only the "Kernspucker": the address option gives the burning glass for this test.
    await page.goto(releaseUrl("bugfight.html?rows=1&weapon=lens"));
    await expect(page.getByRole("heading", { level: 2, name: "Bugfight" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();

    // "Free Play" opens the setup of the next game: the location, the gear and the enemies. "Fight!" starts the game.
    await page.getByRole("button", { name: "Free Play" }).click();
    await expect(page.getByRole("radiogroup", { name: "Location" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Seed Spitter" })).toHaveCount(0);
    // Each button of the gear opens its own screen. "Back" goes back to the setup, to the same tab.
    await page.getByRole("tab", { name: "Gear" }).click();
    for (const [button, heading] of [
      [/^Special:/, "Special weapon"],
      [/^Talismans 0\/3:/, "Talismans"],
      [/^Seed Spitter parts:/, "Seed Spitter parts"],
    ] as const) {
      await page.getByRole("button", { name: button }).click();
      await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
      await page.getByRole("button", { name: /Back/ }).click();
      await expect(page.getByRole("tab", { name: "Gear", selected: true })).toBeVisible();
    }
    await page.getByRole("tab", { name: "Location" }).click();
    // The garden is the first location. A click on another location paints its background at once.
    // The test paints each location one time: a painter with an error shows as a page error at the end.
    // This game is in the garden at night, the game of the next test is in the garden.
    await expect(page.getByRole("radio", { name: "Garden" })).toBeChecked();
    for (const location of [
      "Pond",
      "Sunflowers",
      "Autumn",
      "Greenhouse",
      "Cellar",
      "Ant Nest",
      "Picnic",
      "Forest Floor",
      "Cave",
      "Night",
    ]) {
      await page.getByRole("radio", { name: location }).click();
      await expect(page.getByRole("radio", { name: location })).toBeChecked();
    }
    await page.getByRole("button", { name: "Fight!" }).click();
    await expect(page.getByText("Lives: 7 of 7 spots")).toBeAttached();
    await expect(page.getByRole("heading", { level: 2, name: "Bugfight" })).toHaveCount(0);
    await expect(page.getByLabel("Pollen: 0")).toBeVisible();

    // Seven starts with the "Brennglas" now. The space key burns: the lens gets hot.
    const heat = page.getByRole("progressbar", { name: "Lens heat" });
    await expect(heat).toHaveAttribute("aria-valuenow", "0");
    await page.keyboard.down("Space");
    await expect(heat).not.toHaveAttribute("aria-valuenow", "0", { timeout: 30_000 });
    await page.keyboard.up("Space");

    // The key 2 changes to the gas spray. The display shows the tank, and spraying uses its pressure.
    await page.keyboard.press("2");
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
    await expect(page.getByRole("button", { name: "Free Play" })).toBeVisible();

    // The game speaks English first. In the settings, the player can change to German, and a reload keeps it.
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Deutsch" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Einstellungen" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Einstellungen" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("fits the setup with the round and all enemies without a scrollbar, in English and German, wide and narrow", async ({
    page,
    pageErrors,
  }) => {
    test.setTimeout(120_000);
    /** The elements that scroll: their content is higher than their box. */
    const scrolling = () =>
      page.evaluate(
        () =>
          [...document.querySelectorAll("*")].filter((element) => {
            const { overflowY } = getComputedStyle(element);
            return (
              (overflowY === "auto" || overflowY === "scroll") &&
              element.scrollHeight > element.clientHeight + 1
            );
          }).length,
      );
    for (const size of [
      { width: 1280, height: 720 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(releaseUrl("bugfight.html"));
      // The names of the buttons depend on the language that is on now.
      for (const language of ["English", "Deutsch"]) {
        await page.getByRole("button", { name: /^(Settings|Einstellungen)$/ }).click();
        await page.getByRole("radio", { name: language }).click();
        await page.getByRole("button", { name: /Back|Zurück/ }).click();
        await page.getByRole("button", { name: /^(Free Play|Freies Spiel)$/ }).click();
        // The locations are in the first tab: no item is cut.
        await expect(page.getByRole("radiogroup", { name: /Location|Ort/ })).toBeVisible();
        expect(await scrolling()).toBe(0);
        const cut = await page
          .getByRole("radiogroup", { name: /Location|Ort/ })
          .getByRole("radio")
          .evaluateAll(
            (items) => items.filter((item) => item.scrollWidth > item.clientWidth + 1).length,
          );
        expect(cut).toBe(0);
        await page.getByRole("tab", { name: /^(Gear|Ausrüstung)$/ }).click();
        expect(await scrolling()).toBe(0);
        await page.getByRole("tab", { name: /^(Enemies|Gegner)$/ }).click();
        await expect(page.getByRole("radiogroup", { name: /Waves|Wellen/ })).toBeVisible();
        await expect(
          page.getByRole("toolbar", { name: /Enemies of wave 1|Gegner der Welle 1/ }),
        ).toBeVisible();
        expect(await scrolling()).toBe(0);
        // The tab of the bosses fits too, and the tab of the waves comes back.
        await page.getByRole("radio", { name: /^(Bosses|Bosse)$/ }).click();
        await expect(
          page.getByRole("radiogroup", { name: /Boss of the fight|Boss des Kampfes/ }),
        ).toBeVisible();
        expect(await scrolling()).toBe(0);
        await page.getByRole("radio", { name: /^(Waves|Wellen)$/ }).click();
        await page.getByRole("button", { name: /Back|Zurück/ }).click();
      }
    }
    expect(pageErrors).toEqual([]);
  });

  test("keeps the setup still while the player chooses, and no button is too small for its icons", async ({
    page,
    pageErrors,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(releaseUrl("bugfight.html"));
    await page.getByRole("button", { name: "Free Play" }).click();
    const fight = page.getByRole("button", { name: "Fight!" });
    // "Fight!" stays in its place in each tab.
    const first = await fight.boundingBox();
    for (const tab of ["Gear", "Enemies"]) {
      await page.getByRole("tab", { name: tab }).click();
      expect(await fight.boundingBox()).toEqual(first);
    }
    const crawlers = page.getByRole("radio", { name: "Crawlers", exact: true });
    /** The places of "Fight!" and of a family, to the next pixel: the browser draws parts of a pixel. */
    const box = async (locator: ReturnType<Page["getByRole"]>) => {
      const found = await locator.boundingBox();
      return found === null ? null : [found.x, found.y, found.width, found.height].map(Math.round);
    };
    const place = async () => [await box(fight), await box(crawlers)];
    const start = await place();
    // Three enemies in the first wave, one of them a flyer: its family gets a dot.
    const grid = page.getByRole("toolbar", { name: /Enemies of wave 1/ });
    await grid.getByRole("button", { name: "Fire Ants", exact: true }).click();
    await page.getByRole("radio", { name: "Flyers", exact: true }).click();
    await grid.getByRole("button", { name: "Mosquitoes", exact: true }).click();
    await expect(page.getByRole("toolbar", { name: /Enemies of wave 1 \(3\/3\)/ })).toBeVisible();
    expect(await place()).toEqual(start);
    // The buttons with icons hold all of them: the wave with three enemies, and the parts of the "Kernspucker".
    const cut = async (button: ReturnType<Page["getByRole"]>) =>
      button.evaluate((element) => element.scrollWidth > element.clientWidth + 1);
    expect(await cut(page.getByRole("radio", { name: /^Wave 1/ }))).toBe(false);
    await page.getByRole("tab", { name: "Gear" }).click();
    expect(await cut(page.getByRole("button", { name: /^Seed Spitter parts/ }))).toBe(false);
    await page.getByRole("tab", { name: "Enemies" }).click();
    // The bosses take the room of the families and the enemies.
    await page.getByRole("radio", { name: "Bosses", exact: true }).click();
    expect(await box(fight)).toEqual(start[0]);
    await page.getByRole("radio", { name: "Waves", exact: true }).click();
    // Without an enemy, a line says why "Fight!" is off: the panel does not move.
    await page.getByRole("radio", { name: "Ants", exact: true }).click();
    await grid.getByRole("button", { name: "Ants", exact: true }).click();
    await grid.getByRole("button", { name: "Fire Ants", exact: true }).click();
    await page.getByRole("radio", { name: "Flyers", exact: true }).click();
    await grid.getByRole("button", { name: "Mosquitoes", exact: true }).click();
    await expect(fight).toBeDisabled();
    await expect(page.getByText("Choose at least one enemy.")).toBeVisible();
    expect(await place()).toEqual(start);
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
    await page.getByRole("button", { name: "Free Play" }).click();
    await page.getByRole("button", { name: "Fight!" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Victory" })).toBeVisible({
      timeout: 120_000,
    });
    // The end screen has the score.
    await expect(page.getByText(/^Pollen collected: \d+$/)).toBeVisible();
    await page.getByRole("button", { name: "Play again" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Victory" })).toHaveCount(0);
    await expect(page.getByText(/^Lives: \d of 7 spots$/)).toBeAttached();
    expect(pageErrors).toEqual([]);
  });
});
