import { expect } from "@playwright/test";
import { fakeClaude, readDataFile, releaseUrl, setUpAi, test, withDataFolder } from "./helpers.ts";

/** The date of today as "YYYY-MM-DD", in local time like the app. */
function todayText(): string {
  const now = new Date();
  return [
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

test.describe("trainingsbuch in Chrome and Edge", () => {
  test("shows moving exercise figures in an opened workout", async ({ page, pageErrors }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await page.getByRole("button", { name: /^Fran/ }).click();

    const thruster = page.getByRole("button", { name: "Thruster von der Seite anhalten" });
    await thruster.scrollIntoViewIfNeeded();
    const first = await thruster.innerHTML();
    await expect.poll(() => thruster.innerHTML()).not.toBe(first);

    await page
      .getByRole("radiogroup", { name: "Variante von Pull-up" })
      .getByRole("radio", { name: "Strict" })
      .click();
    await expect(
      page.getByRole("button", { name: "Pull-up Strict von der Seite anhalten" }),
    ).toBeVisible();

    await thruster.click();
    const stopped = page.getByRole("button", { name: "Thruster von der Seite abspielen" });
    const paused = await stopped.innerHTML();
    await page.waitForTimeout(200);
    expect(await stopped.innerHTML()).toBe(paused);

    await page.getByRole("button", { name: "Thruster von vorn zeigen" }).click();
    await expect(page.getByRole("button", { name: "Thruster von vorn abspielen" })).toBeVisible();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(320);
    expect(pageErrors).toEqual([]);
  });

  test("shows all exercises with their forms in the tab Übungen", async ({ page, pageErrors }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await page.getByRole("tab", { name: "Übungen" }).click();

    await page.getByLabel("Übung suchen").fill("run");
    const run = page.getByRole("button", { name: "Run Free von der Seite anhalten" });
    const first = await run.innerHTML();
    await expect.poll(() => run.innerHTML()).not.toBe(first);
    await page
      .getByRole("radiogroup", { name: "Variante von Run" })
      .getByRole("radio", { name: "Overhead" })
      .click();
    await expect(
      page.getByRole("button", { name: "Run Overhead von der Seite anhalten" }),
    ).toBeVisible();

    await page.getByLabel("Übung suchen").fill("");
    await page.getByRole("heading", { name: "Tragen & Sonstiges" }).scrollIntoViewIfNeeded();
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(320);
    expect(pageErrors).toEqual([]);
  });

  test("logs a result for Fran and keeps it after a reload", async ({ page, pageErrors }) => {
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    await page.getByLabel("Suchen").fill("fran");
    await page.getByRole("button", { name: /^Fran/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Fran" })).toBeVisible();

    await page.getByRole("button", { name: "Ergebnis eintragen" }).click();
    const dialog = page.getByRole("dialog", { name: "Ergebnis eintragen" });
    await dialog.getByLabel("Datum").fill("2026-11-17");
    await dialog.getByLabel("Minuten").fill("4");
    await dialog.getByLabel("Sekunden").fill("5");
    // Fran has one exercise with a weight: the row of weights has the thruster.
    await expect(dialog.getByLabel("Übung")).toHaveValue("thruster");
    await dialog.getByLabel("Gewicht in kg").fill("43");
    await dialog.getByLabel("Notizen (optional)").fill("Unbroken");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    await expect(
      page.getByRole("region", { name: "Deine Ergebnisse" }).getByText("4:05"),
    ).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    const saved = JSON.parse(
      (await readDataFile(page, "trainingsbuch/trainingsbuch.json")) ?? "",
    ) as {
      data: { results: { workoutId: string; date: string; score: unknown; loads: unknown }[] };
    };
    expect(saved.data.results).toMatchObject([
      {
        workoutId: "fran",
        date: "2026-11-17",
        score: { kind: "time", seconds: 245 },
        loads: [{ exercise: "thruster", kg: 43 }],
      },
    ]);

    // A reload shows the open workout again. The back button of the browser shows the list.
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Fran" })).toBeVisible();
    await page.goBack();
    await page.getByRole("tab", { name: "Verlauf" }).click();

    await expect(page.getByRole("button", { name: /^Fran.*4:05/ })).toBeVisible();
    await page.goForward();
    await expect(page.getByRole("heading", { level: 2, name: "Fran" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("plans workouts as next, sorts them by drag and drop and keeps the order", async ({
    page,
    pageErrors,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    for (const name of ["Fran", "Cindy", "Grace"]) {
      await page.getByLabel("Suchen").fill(name.toLowerCase());
      await page.getByRole("button", { name: new RegExp(`^${name} `) }).click();
      await page.getByRole("button", { name: "Als Nächstes" }).click();
      await expect(page.getByRole("button", { name: "Als Nächstes" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await page.getByRole("button", { name: "Alle Workouts" }).click();
    }
    await page.getByRole("tab", { name: "Als Nächstes" }).click();

    const list = page.getByRole("list", { name: "Als Nächstes" });
    const grips = list.getByRole("button", { name: /verschieben$/ });
    const order = () =>
      grips.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label")));
    await expect
      .poll(order)
      .toEqual(["Fran verschieben", "Cindy verschieben", "Grace verschieben"]);
    // Drag "Grace" by its grip onto the upper half of "Fran": it goes before it.
    const grip = list.getByRole("button", { name: "Grace verschieben" });
    await expect(grip).toHaveCSS("cursor", "grab");
    // Not at the corner: the card is round there, and the point is not on the card.
    await grip.dragTo(list.getByRole("button", { name: /^Fran Noch nicht gemacht/ }), {
      targetPosition: { x: 40, y: 10 },
    });
    await expect
      .poll(order)
      .toEqual(["Grace verschieben", "Fran verschieben", "Cindy verschieben"]);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(320);

    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    const saved = JSON.parse(
      (await readDataFile(page, "trainingsbuch/trainingsbuch.json")) ?? "",
    ) as { data: { upNext: string[] } };
    expect(saved.data.upNext).toEqual(["grace", "fran", "cindy"]);

    await page.reload();
    await page.getByRole("tab", { name: "Als Nächstes" }).click();
    await expect
      .poll(order)
      .toEqual(["Grace verschieben", "Fran verschieben", "Cindy verschieben"]);
    expect(pageErrors).toEqual([]);
  });

  test("goes back to the list at the same place, also after a bookmark", async ({
    page,
    pageErrors,
  }) => {
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    // The mouse stays where the button was. A card under the mouse grows on hover, and the page
    // then keeps the scroll position a few pixels off. Move the mouse away from the list.
    await page.mouse.move(0, 0);

    // Murph is far down in the list.
    const murph = page.getByRole("button", { name: /^Murph/ });
    await murph.scrollIntoViewIfNeeded();
    const listScroll = await page.evaluate(() => window.scrollY);
    expect(listScroll).toBeGreaterThan(500);
    // A click with the mouse: `murph.click()` can scroll the page again before the click.
    const box = await murph.boundingBox();
    if (box === null) throw new Error("The card of Murph has no size.");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole("heading", { level: 2, name: "Murph" })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.goBack();
    await expect(murph).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(listScroll);

    // A bookmark of the detail in a new page load: the back button shows the list and stays in
    // the app.
    await page.goto("about:blank");
    await page.goto(`${releaseUrl("trainingsbuch.html")}#murph`);
    await expect(page.getByRole("heading", { level: 2, name: "Murph" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("tab", { name: "Workouts" })).toBeVisible();
    expect(page.url()).toBe(releaseUrl("trainingsbuch.html"));
    expect(pageErrors).toEqual([]);
  });

  test("records a result with the AI after the user confirms it", async ({ page, pageErrors }) => {
    const today = todayText();
    const answer = {
      status: "draft",
      message: "Fran in 6:42, Rx.",
      draft: {
        workoutId: "fran",
        newWorkout: null,
        date: today,
        division: "rx",
        score: { seconds: 402, capped: false, rounds: null, reps: null, kg: null },
        loads: [],
        notes: "Pull-ups in 3 Sätzen",
      },
    };
    const requests = await fakeClaude(page, answer);
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    // Without a key, the dialog first asks for the AI setup.
    await page.getByRole("button", { name: "Mit KI eintragen" }).click();
    const entry = await setUpAi(page, "Mit KI eintragen");

    await entry.getByLabel("Was hast du trainiert?").fill("Fran 6:42 Rx, Pull-ups in 3 Sätzen");
    // A small photo of the whiteboard: the app keeps it with the chat.
    const board = await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(40, 30);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no 2D context");
      context.fillStyle = "#3366cc";
      context.fillRect(0, 0, 40, 30);
      const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
      return btoa(String.fromCharCode(...bytes));
    });
    await entry.getByLabel("Foto-Datei").setInputFiles({
      name: "board.png",
      mimeType: "image/png",
      buffer: Buffer.from(board, "base64"),
    });
    await entry.getByRole("button", { name: "Senden" }).click();
    const card = entry.getByRole("region", { name: "Dein Eintrag" });
    await expect(card.getByText("6:42 · Rx")).toBeVisible();
    await expect(entry.getByText("3.120 Token")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("Fran 6:42 Rx, Pull-ups in 3 Sätzen");
    expect(requests[0]).toContain('"cache_control":{"type":"ephemeral"}');

    await card.getByRole("button", { name: "Ergebnis speichern" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Fran" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    const file = (await readDataFile(page, "trainingsbuch/trainingsbuch.json")) ?? "";
    expect(JSON.parse(file)).toMatchObject({
      data: { results: [{ workoutId: "fran", date: today, notes: "Pull-ups in 3 Sätzen" }] },
    });
    expect(file).not.toContain("sk-ant-e2e");

    // A reload shows the open workout again, with the chat that led to the result.
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Fran" })).toBeVisible();
    await page.getByRole("button", { name: /^KI-Chat vom .* ansehen$/ }).click();
    const chat = page.getByRole("dialog", { name: "Chat zum Eintrag" });
    await expect(chat.getByText("Fran 6:42 Rx, Pull-ups in 3 Sätzen")).toBeVisible();
    await expect(chat.getByText("Fran in 6:42, Rx.")).toBeVisible();
    // The photo comes from the app folder after the reload.
    const photo = chat.getByRole("img", { name: "Foto: board.png" });
    await expect(photo).toBeVisible();
    expect(await photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(40);
    await page.keyboard.press("Escape");
    await expect(chat).toBeHidden();
    await page.getByRole("button", { name: "Alle Workouts" }).click();
    await page.getByRole("tab", { name: "Verlauf" }).click();
    await expect(page.getByRole("button", { name: /^Fran.*6:42/ })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("answers a question about a workout with the AI", async ({ page, pageErrors }) => {
    const requests = await fakeClaude(page, {
      answer: "Teile die Thruster 11-10, 8-7, 5-4.",
      followUps: ["Und die Pull-ups?"],
      pageNotes: null,
    });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await page.getByRole("button", { name: /^Fran/ }).click();

    await page.getByRole("button", { name: "Frag die KI" }).click();
    const chat = await setUpAi(page, "Frag die KI");
    await chat.getByRole("button", { name: "Wie gehe ich das Workout am besten an?" }).click();
    await expect(chat.getByText("Teile die Thruster 11-10, 8-7, 5-4.")).toBeVisible();
    await expect(chat.getByRole("button", { name: "Und die Pull-ups?" })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('"type":"web_fetch_20250910"');
    expect(requests[0]).toContain("https://www.crossfit.com/benchmark/fran");
    expect(pageErrors).toEqual([]);
  });

  test("adds a new workout without a result from a text with the AI", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, {
      status: "workout",
      message: null,
      workout: {
        name: "Freitag Chipper",
        scoreType: "time",
        timeCapMinutes: null,
        rounds: 5,
        parts: [
          {
            exercise: "thruster",
            amount: 15,
            unit: "reps",
            kg: 43,
            kgWomen: 29,
            boxInches: null,
            boxInchesWomen: null,
          },
        ],
        notes: "",
      },
    });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();

    await page.getByRole("button", { name: "Eigenes Workout" }).click();
    await page.getByRole("button", { name: "Mit KI ausfüllen" }).click();
    const reader = await setUpAi(page, "Workout mit KI ausfüllen");
    await reader.getByLabel("Das Workout").fill("5 RFT: 15 Thruster 43/29 kg");
    await reader.getByRole("button", { name: "Workout lesen" }).click();

    const form = page.getByRole("dialog", { name: "Eigenes Workout" });
    await expect(form.getByText("Von der KI gelesen")).toBeVisible();
    await expect(form.getByLabel("Name (optional)")).toHaveValue("Freitag Chipper");
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("5 RFT: 15 Thruster 43/29 kg");

    await form.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Freitag Chipper" })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    const file = (await readDataFile(page, "trainingsbuch/trainingsbuch.json")) ?? "";
    expect(JSON.parse(file)).toMatchObject({
      data: { workouts: [{ name: "Freitag Chipper", rounds: 5 }], results: [] },
    });
    expect(pageErrors).toEqual([]);
  });
});

test.describe("trainingsbuch on a phone", () => {
  test.use({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });

  test("takes a photo with the camera and sends a smaller JPEG to the AI", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, {
      status: "question",
      message: "Welches Workout ist das?",
      draft: null,
    });
    await withDataFolder(page);
    await page.goto(releaseUrl("trainingsbuch.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await page.getByRole("button", { name: "Mit KI eintragen" }).click();
    const entry = await setUpAi(page, "Mit KI eintragen");

    // A camera photo: 4000 × 3000 pixels and larger than the limit of 3.75 MiB.
    const photo = await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(4000, 3000);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("no 2D context");
      const pixels = context.createImageData(4000, 3000);
      for (let index = 0; index < pixels.data.length; index += 1) {
        pixels.data[index] = index % 4 === 3 ? 255 : Math.floor(Math.random() * 256);
      }
      context.putImageData(pixels, 0, 0);
      const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.95 });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let text = "";
      for (const byte of bytes) text += String.fromCharCode(byte);
      return btoa(text);
    });
    const buffer = Buffer.from(photo, "base64");
    expect(buffer.length).toBeGreaterThan((5 * 1024 * 1024 * 3) / 4);

    await expect(entry.getByRole("button", { name: "Foto aufnehmen" })).toBeVisible();
    await entry
      .getByLabel("Kamera")
      .setInputFiles({ name: "kamera.jpg", mimeType: "image/jpeg", buffer });
    await expect(entry.getByText("kamera.jpg")).toBeVisible();
    await entry.getByRole("button", { name: "Senden" }).click();
    await expect(entry.getByText("Welches Workout ist das?")).toBeVisible();

    // The AI got a JPEG with 1568 pixels on the long edge.
    type Part = { type: string; source?: { media_type: string; data: string } };
    const body = JSON.parse(requests[0] ?? "") as { messages: { content: Part[] }[] };
    const image = body.messages[0]?.content.find((part) => part.type === "image")?.source;
    expect(image?.media_type).toBe("image/jpeg");
    const size = await page.evaluate(async (base64) => {
      const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));
      return [bitmap.width, bitmap.height];
    }, image?.data ?? "");
    expect(size).toEqual([1568, 1176]);
    expect(pageErrors).toEqual([]);
  });
});
