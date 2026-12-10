import { expect, type Page } from "@playwright/test";
import {
  fakeClaude,
  FOLDER_NAME,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
} from "./helpers.ts";

const FILE = "belege/belege.json";
const YEAR = new Date().getFullYear();

type SavedFile = {
  data: {
    receipts: {
      title: string;
      items: { text: string; amountCents: number }[];
      file: { name: string; originalName: string; type: string } | null;
    }[];
  };
};

/** The answer of the fake AI: an invoice with a book for work and a private item. */
const ANSWER = {
  status: "receipt",
  message: null,
  vendor: "Thalia",
  date: `${String(YEAR)}-03-15`,
  total: 52.98,
  title: "Fachbuch TypeScript",
  items: [
    { text: "Fachbuch TypeScript", amount: 49.99, category: "Fachliteratur", fits: true },
    { text: "Zahnbürste", amount: 2.99, category: "Sonstiges", fits: false },
  ],
};

async function savedFile(page: Page): Promise<SavedFile> {
  await expect(page.getByRole("status").filter({ hasText: "Gespeichert" })).toBeVisible();
  return JSON.parse((await readDataFile(page, FILE)) ?? "") as SavedFile;
}

/** Sets up the AI with a fake key: the page shows "KI einrichten" first. */
async function setUpAi(page: Page) {
  await page.getByRole("button", { name: "KI einrichten" }).click();
  const setup = page.getByRole("dialog", { name: "KI einrichten" });
  await setup.getByLabel("API-Key").fill("sk-ant-e2e");
  await setup.getByRole("button", { name: "Verbindung prüfen" }).click();
  await expect(setup.getByText(/Der Key funktioniert/)).toBeVisible();
  await setup.getByRole("button", { name: "Speichern" }).click();
  await expect(setup).toBeHidden();
}

test.describe("belege in Chrome and Edge", () => {
  test("reads a PDF invoice with the AI, keeps the checked line and the file, and shows it after a reload", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("belege.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    await expect(
      page.getByText(`Noch keine Belege in Werbungskosten ${String(YEAR)}.`),
    ).toBeVisible();

    await page.getByRole("button", { name: "Beleg hinzufügen" }).click();
    await page.getByLabel("Beleg-Datei").setInputFiles({
      name: "Rechnung 4711.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 Rechnung"),
    });
    await setUpAi(page);
    await page.getByRole("button", { name: "Mit KI lesen" }).click();

    await expect(
      page.getByRole("checkbox", { name: "Fachbuch TypeScript übernehmen" }),
    ).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Zahnbürste übernehmen" })).not.toBeChecked();
    await expect(page.getByRole("textbox", { name: "Titel" })).toHaveValue("Fachbuch TypeScript");
    expect(requests[0]).toContain('"type":"document"');
    await page.getByRole("button", { name: "Speichern" }).click();

    await expect(
      page.getByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeVisible();
    await expect(page.getByTitle("Beleg: Fachbuch TypeScript")).toBeVisible();
    const saved = await savedFile(page);
    const receipt = saved.data.receipts[0];
    expect(receipt?.items).toEqual([
      expect.objectContaining({ text: "Fachbuch TypeScript", amountCents: 4999 }),
    ]);
    expect(receipt?.file).toMatchObject({
      originalName: "Rechnung 4711.pdf",
      type: "application/pdf",
    });
    expect(await readDataFile(page, `belege/${receipt?.file?.name ?? ""}`)).toBe(
      "%PDF-1.4 Rechnung",
    );

    await page.reload();
    await expect(
      page.getByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 2, name: String(YEAR) })).toBeVisible();
    const sums = page.getByRole("list", { name: "Summen nach Kategorie" });
    await expect(sums).toContainText("Fachliteratur");
    await expect(sums).toContainText("49,99 €");
    expect(pageErrors).toEqual([]);
  });
});
