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
      items: { text: string; amountCents: number; photo: string | null }[];
      skipped: { text: string; amountCents: number | null }[];
      file: { name: string; originalName: string; type: string } | null;
    }[];
  };
};

/** A PNG image of 2 × 1 pixels, as a phone would give a photo. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGM4EaDxX6PixH8AEvsEp4W07HkAAAAASUVORK5CYII=",
  "base64",
);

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

/**
 * Sets up the AI with a fake key, with the button in the header. The page shows the setup notice
 * first, and the AI at once after the save.
 */
async function setUpAi(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "KI einrichten" }).click();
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
    expect(receipt?.skipped).toEqual([
      expect.objectContaining({ text: "Zahnbürste", amountCents: 299 }),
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
    await page.getByRole("button", { name: "Nicht übernommen (1)" }).click();
    await expect(page.getByRole("list", { name: "Nicht übernommen" })).toContainText("Zahnbürste");

    // A photo of the book: the app makes a JPEG of it in the app folder.
    await page.getByRole("button", { name: "Foto zu Fachbuch TypeScript hinzufügen" }).click();
    const dialog = page.getByRole("dialog", { name: "Foto: Fachbuch TypeScript" });
    await dialog
      .getByLabel("Foto-Datei für Fachbuch TypeScript")
      .setInputFiles({ name: "buch.png", mimeType: "image/png", buffer: PNG });
    await expect(dialog.getByRole("img", { name: "Foto von Fachbuch TypeScript" })).toBeVisible();
    // The open dialog hides the status line from the screen reader.
    await dialog.getByRole("button", { name: "Fertig" }).click();
    const photo = (await savedFile(page)).data.receipts[0]?.items[0]?.photo ?? "";
    expect(photo).toMatch(/^foto-[0-9a-f]{16}\.jpg$/);
    expect(await readDataFile(page, `belege/${photo}`)).not.toBeNull();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Foto von Fachbuch TypeScript" }).locator("img"),
    ).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("heading", { level: 2, name: String(YEAR) })).toBeVisible();
    const sums = page.getByRole("list", { name: "Summen nach Kategorie" });
    await expect(sums).toContainText("Fachliteratur");
    await expect(sums).toContainText("49,99 €");
    expect(pageErrors).toEqual([]);
  });

  test("opens a dropped PDF file in a new receipt, and takes a pasted screenshot in the form", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(page, ANSWER);
    await withDataFolder(page);
    await page.goto(releaseUrl("belege.html"));
    await page.getByRole("button", { name: "Ordner wählen …" }).click();
    await page.getByRole("button", { name: "Beleg hinzufügen" }).click();
    await page.getByLabel("Beleg-Datei").setInputFiles({
      name: "leer.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await setUpAi(page);
    await page.getByRole("button", { name: "Zurück" }).click();

    // Drag a PDF file from the computer onto the main page.
    const pdf = await page.evaluateHandle(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["%PDF-1.4"], "Rechnung 4712.pdf", { type: "application/pdf" }));
      return transfer;
    });
    await page.dispatchEvent("main", "dragenter", { dataTransfer: pdf });
    await expect(page.getByText("Foto oder PDF hier ablegen")).toBeVisible();
    await page.dispatchEvent("main", "drop", { dataTransfer: pdf });
    await expect(page.getByText("Foto oder PDF hier ablegen")).toBeHidden();

    await expect(page.getByRole("heading", { level: 2, name: "Neuer Beleg" })).toBeVisible();
    await expect(page.getByText("Rechnung 4712.pdf")).toBeVisible();
    await expect(page.getByText("Die KI hat den Beleg gelesen.")).toBeVisible();
    expect(requests).toHaveLength(1);

    // Paste a screenshot: it replaces the file, and the AI reads it.
    await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["png"], "image.png", { type: "image/png" }));
      window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: transfer }));
    });
    await expect(page.getByText("image.png")).toBeVisible();
    await expect.poll(() => requests.length).toBe(2);
    expect(requests[1]).toContain('"type":"image"');

    // A paste of a text with an image (for example from Word) stays a text in the title.
    const title = page.getByRole("textbox", { name: "Titel" });
    await title.fill("");
    await title.focus();
    await page.evaluate(() => {
      const transfer = new DataTransfer();
      transfer.setData("text/plain", "Kopierter Text");
      transfer.items.add(new File(["png"], "bild.png", { type: "image/png" }));
      document.activeElement?.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: transfer, bubbles: true }),
      );
    });
    await expect(page.getByText("bild.png")).toHaveCount(0);

    // Back and forward: the dropped file is not read a second time.
    await page.goBack();
    await page.goForward();
    await expect(page.getByRole("heading", { level: 2, name: "Neuer Beleg" })).toBeVisible();
    await expect(page.getByText(/nach dem Neuladen weg/)).toBeVisible();
    expect(requests).toHaveLength(2);

    // A drop on the page of the groups opens a new receipt, and the app stays.
    await page.getByRole("button", { name: "Zurück" }).click();
    await page.getByRole("button", { name: "Gruppen" }).click();
    await page.dispatchEvent("main", "dragenter", { dataTransfer: pdf });
    await page.dispatchEvent("main", "drop", { dataTransfer: pdf });
    await expect(page.getByRole("heading", { level: 2, name: "Neuer Beleg" })).toBeVisible();
    await expect.poll(() => requests.length).toBe(3);
    expect(pageErrors).toEqual([]);
  });
});
