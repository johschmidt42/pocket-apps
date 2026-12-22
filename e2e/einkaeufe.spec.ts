import { expect } from "@playwright/test";
import {
  fakeClaude,
  FOLDER_NAME,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
} from "./helpers.ts";

const FILE = "einkaeufe/einkaeufe.json";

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
    },
    {
      text: "KOHLRABI",
      name: "Kohlrabi",
      quantity: 1,
      unit: "piece",
      amount: 0.99,
      category: "produce",
    },
    {
      text: null,
      name: "Rabatt auf Kohlrabi",
      quantity: 1,
      unit: "piece",
      amount: -0.1,
      category: "produce",
    },
  ],
};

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

    await page.getByRole("banner").getByRole("button", { name: "KI einrichten" }).click();
    const setup = page.getByRole("dialog", { name: "KI einrichten" });
    await setup.getByLabel("API-Key").fill("sk-ant-e2e");
    await setup.getByRole("button", { name: "Verbindung prüfen" }).click();
    await expect(setup.getByText(/Der Key funktioniert/)).toBeVisible();
    await setup.getByRole("button", { name: "Speichern" }).click();
    await expect(setup).toBeHidden();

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

    // The main page starts with the year of the newest purchase.
    await page.goBack();
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "2022" })).toBeVisible();
    await page.getByRole("button", { name: /Fleisch & Fisch/ }).click();
    await expect(page.getByRole("list", { name: "Produkte: Fleisch & Fisch" })).toContainText(
      "Thunfischfilet",
    );
    const timeline = page.getByRole("group", { name: "Zeitstrahl" });
    await timeline.getByRole("button", { name: /^Dezember: 1 Einkauf/ }).click();
    await expect(page.getByLabel("Monat")).toHaveValue("12");
    await timeline.getByRole("button", { name: /09\.12\.2022/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Edeka" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
