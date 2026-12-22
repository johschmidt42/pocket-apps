import { expect, type Page } from "@playwright/test";
import {
  fakeClaude,
  FOLDER_NAME,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
} from "./helpers.ts";

const FILE = "einkaeufe/einkaeufe.json";

/** A PNG image of 2 × 1 pixels, as a phone would give a photo. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGM4EaDxX6PixH8AEvsEp4W07HkAAAAASUVORK5CYII=",
  "base64",
);

/** The answer of the fake AI: a receipt with an article, a quantity and a discount. */
const ANSWER = {
  status: "receipt",
  message: null,
  store: "Edeka",
  branch: "Musterstr. 3, Würzburg",
  date: "2022-12-09",
  time: "19:26",
  total: 3.87,
  items: [
    {
      text: "G&G THUNFISCHFILET",
      name: "Thunfischfilet",
      quantity: 2,
      unit: "piece",
      amount: 2.98,
      category: "meat",
      note: "In Öl oder in Wasser?",
    },
    {
      text: "KOHLRABI",
      name: "Kohlrabi",
      quantity: 1,
      unit: "piece",
      amount: 0.99,
      category: "produce",
      note: null,
    },
    {
      text: null,
      name: "Rabatt auf Kohlrabi",
      quantity: 1,
      unit: "piece",
      amount: -0.1,
      category: "produce",
      note: null,
    },
  ],
};

/** Sets up the AI with a fake key, with the button in the header. */
async function setUpAi(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "KI einrichten" }).click();
  const setup = page.getByRole("dialog", { name: "KI einrichten" });
  await setup.getByLabel("API-Key").fill("sk-ant-e2e");
  await setup.getByRole("button", { name: "Verbindung prüfen" }).click();
  await expect(setup.getByText(/Der Key funktioniert/)).toBeVisible();
  await setup.getByRole("button", { name: "Speichern" }).click();
  await expect(setup).toBeHidden();
}

test.describe("einkaeufe in Chrome and Edge", () => {
  test("reads a receipt with the AI, keeps it, and shows it on the timeline after a reload", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("einkaeufe.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Noch keine Einkäufe" })).toBeVisible();

    await setUpAi(page);

    // The AI reads the file at once and fills the form.
    await page.getByRole("button", { name: "Einkauf hinzufügen" }).click();
    await page.getByLabel("Bon-Datei").setInputFiles({
      name: "Kassenbon.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Bon"),
    });
    await expect(page.getByText("Passt zum Bon")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('"type":"document"');
    await page.getByRole("button", { name: "Speichern" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Edeka" })).toBeVisible();
    await expect(page.getByTitle("Beleg: Edeka, Fr., 09.12.2022")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Gespeichert" })).toBeVisible();
    expect(await readDataFile(page, FILE)).toContain('"text": "G&G THUNFISCHFILET"');
    expect(await readDataFile(page, "einkaeufe/2022-12-09-edeka.pdf")).toBe("%PDF-1.4 Bon");

    // The doubt of the AI shows until the user says that the item is right.
    await expect(page.getByText("In Öl oder in Wasser?")).toBeVisible();
    await page.getByRole("button", { name: "Stimmt nicht: Thunfischfilet" }).click();
    await page.getByLabel("Kategorie von Thunfischfilet").selectOption("pantry");
    await page.getByRole("dialog").getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByText("In Öl oder in Wasser?")).toBeHidden();
    await expect.poll(() => readDataFile(page, FILE)).not.toContain("In Öl oder in Wasser?");

    // A photo of the item: the app makes a JPEG of it in the app folder.
    await page.getByRole("button", { name: "Foto zu Thunfischfilet hinzufügen" }).click();
    await page
      .getByLabel("Foto-Datei für Thunfischfilet")
      .setInputFiles({ name: "dose.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("img", { name: "Foto von Thunfischfilet" })).toBeVisible();
    await page.getByRole("button", { name: "Fertig" }).click();
    await expect.poll(() => readDataFile(page, FILE)).toMatch(/"photo": "foto-[0-9a-f]{16}\.jpg"/);

    // The main page starts with the year of the newest purchase.
    await page.goBack();
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "2022" })).toBeVisible();
    await page.getByRole("button", { name: /Brot & Vorräte/ }).click();
    await expect(page.getByRole("list", { name: "Produkte: Brot & Vorräte" })).toContainText(
      "Thunfischfilet",
    );
    const timeline = page.getByRole("group", { name: "Zeitstrahl" });
    await timeline.getByRole("button", { name: /^Dezember: 1 Einkauf/ }).click();
    await expect(page.getByLabel("Monat")).toHaveValue("12");
    await timeline.getByRole("button", { name: /09\.12\.2022/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Edeka" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("does not read a dropped file that another file replaced before the setup of the AI", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("einkaeufe.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await expect(page.getByRole("heading", { name: "Noch keine Einkäufe" })).toBeVisible();
    const dropped = await page.evaluateHandle(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["%PDF-1.4"], "Alt.pdf", { type: "application/pdf" }));
      return transfer;
    });
    await page.dispatchEvent("main", "drop", { dataTransfer: dropped });
    await expect(page.getByText("Alt.pdf")).toBeVisible();
    await page.getByLabel("Bon-Datei").setInputFiles({
      name: "Neu.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Neu"),
    });
    await setUpAi(page);

    await expect(page.getByRole("button", { name: "Mit KI lesen" })).toBeVisible();
    expect(requests).toHaveLength(0);
    await page.getByRole("button", { name: "Mit KI lesen" }).click();
    await expect(page.getByText("Passt zum Bon")).toBeVisible();
    expect(requests[0]).toContain(Buffer.from("%PDF-1.4 Neu").toString("base64"));
    expect(pageErrors).toEqual([]);
  });
});
