import { expect, type Page } from "@playwright/test";
import {
  fakeClaude,
  FOLDER_NAME,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
} from "./helpers.ts";

const FILE = "stock-orders/stock-orders.json";

/** The answer of the fake AI. The values are made up. */
const ANSWER = {
  status: "order",
  message: null,
  kind: "buy",
  name: "iShares Core MSCI World UCITS ETF (Acc)",
  isin: "IE00B4L5Y983",
  wkn: "A0RPWH",
  date: "2025-01-20",
  time: "10:15",
  shares: 4.9975,
  price: 100.05,
  fees: 0,
  tax: 0,
  total: 500,
  savingsPlan: true,
  broker: "DKB",
  venue: "Außerbörslich (Tradegate)",
  orderNumber: "111111/11.00",
  settlementDate: "2025-01-22",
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

test.describe("stock-orders in Chrome and Edge", () => {
  test("reads a statement with the AI, takes a sale by hand, and shows both on the timeline", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("stock-orders.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Noch keine Orders" })).toBeVisible();
    await setUpAi(page);

    // The AI reads the file at once and fills the form.
    await page.getByRole("button", { name: "Order hinzufügen" }).click();
    await page.getByLabel("Abrechnung-Datei").setInputFiles({
      name: "Kauf.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Kauf"),
    });
    await expect(page.getByText("Anteile, Kurs und Betrag passen zusammen")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('"type":"document"');
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("heading", { level: 2, name: ANSWER.name })).toBeVisible();
    await expect(page.getByTitle("Beleg: Kauf vom Mo., 20.01.2025")).toBeVisible();
    await expect.poll(() => readDataFile(page, FILE)).toContain('"shares": 4.9975');
    expect(await readDataFile(page, "stock-orders/2025-01-20-kauf-a0rpwh.pdf")).toBe(
      "%PDF-1.4 Kauf",
    );

    // A sale by hand, of the known security.
    await page.getByRole("button", { name: "Zurück" }).click();
    await page.getByRole("button", { name: "Order hinzufügen" }).click();
    await page.getByRole("radio", { name: "Verkauf" }).click();
    await page.getByLabel("Wertpapier").selectOption(ANSWER.name);
    await page.getByLabel("Datum").fill("2026-03-02");
    await page.getByLabel("Anteile").fill("2");
    await page.getByLabel("Kurs je Anteil").fill("110,5");
    await page.getByRole("button", { name: "Übernehmen" }).click();
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByText("Erhalten")).toBeVisible();
    await expect.poll(() => readDataFile(page, FILE)).toContain('"totalCents": 22100');

    // The timeline shows both years, also after a reload.
    await page.getByRole("button", { name: "Zurück" }).click();
    await page.reload();
    const timeline = page.getByRole("group", { name: "Zeitstrahl" });
    await expect(timeline.getByRole("button", { name: /^2026: 1 Order, verkauft/ })).toBeVisible();
    await timeline.getByRole("button", { name: /^2025: 1 Order, gekauft/ }).click();
    await expect(page.getByLabel("Zeitraum")).toHaveValue("2025");
    await timeline.getByRole("button", { name: /^Januar 2025/ }).click();
    await expect(page.getByRole("heading", { name: "Januar 2025" })).toBeFocused();
    await page.getByRole("button", { name: /20\.01\.2025/ }).click();
    await expect(page.getByRole("heading", { level: 2, name: ANSWER.name })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
