import { expect, type Page } from "@playwright/test";
import {
  fakeClaude,
  FOLDER_NAME,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
} from "./helpers.ts";

const FILE = "auszuege/auszuege.json";

/** The answer of the fake AI. The values are made up, and the IBAN is a public example. */
const ANSWER = {
  status: "statement",
  message: null,
  statements: [
    {
      bank: "DKB",
      kind: "giro",
      name: "Girokonto",
      number: "DE02 1203 0000 0000 2020 51",
      label: "1/2024",
      from: "2024-01-01",
      to: "2024-01-31",
      opening: 1000,
      closing: 200,
      bookings: [
        {
          date: "2024-01-15",
          amount: -800,
          party: "Hausverwaltung Muster",
          purpose: "Miete Januar",
          type: "Dauerauftrag",
          page: 1,
        },
      ],
      holdings: [],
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

test.describe("auszuege in Chrome and Edge", () => {
  test("reads a statement with the AI, finds a booking, and keeps all after a reload", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("auszuege.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Noch keine Auszüge" })).toBeVisible();
    await setUpAi(page);

    // The AI reads the file at once and fills the form.
    await page.getByRole("button", { name: "Auszug hinzufügen" }).click();
    await page.getByLabel("Auszug-Datei").setInputFiles({
      name: "Kontoauszug.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Auszug"),
    });
    await expect(page.getByText("Anfangsstand und Buchungen ergeben den Endstand.")).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain('"type":"document"');
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByText("Miete Januar")).toBeVisible();
    await expect.poll(() => readDataFile(page, FILE)).toContain('"amountCents": -80000');
    expect(await readDataFile(page, "auszuege/2024-01-31-dkb-girokonto-2051.pdf")).toBe(
      "%PDF-1.4 Auszug",
    );

    // The account and its search, also after a reload.
    await page.getByRole("button", { name: "Zurück zum Konto" }).click();
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "DKB Girokonto" })).toBeVisible();
    await page.getByLabel("Buchungen suchen").fill("miete 800,00");
    await page.getByRole("button", { name: /Hausverwaltung Muster/ }).click();
    await expect(page.getByText("Seite 1")).toBeVisible();

    // A note for the booking.
    await page.getByRole("button", { name: /^Notiz hinzufügen: Hausverwaltung Muster/ }).click();
    await page.getByLabel("Deine Notiz").fill("Mit Heizung");
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("button", { name: "Notiz ändern: Mit Heizung" })).toBeVisible();
    await expect.poll(() => readDataFile(page, FILE)).toContain("Mit Heizung");

    await page.goBack();
    await expect(page.getByRole("heading", { name: "Übersicht" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Konten" })).toContainText(
      "1 Auszug bis 31.01.2024",
    );
    expect(pageErrors).toEqual([]);
  });
});
