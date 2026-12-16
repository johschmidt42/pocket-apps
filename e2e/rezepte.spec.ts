import { expect, type Page } from "@playwright/test";
import {
  dataFileText,
  fakeClaude,
  listApps,
  readDataFile,
  releaseUrl,
  setUpAi,
  test,
  withDataFolder,
  writeDataFile,
} from "./helpers.ts";

const app = listApps().find((candidate) => candidate.name === "rezepte");
if (!app) throw new Error("App rezepte is missing.");
const version = app.version;
const FILE = "rezepte/rezepte.json";

type SavedFile = {
  app: string;
  schemaVersion: number;
  savedWith: string;
  data: {
    recipes: {
      title: string;
      notes: string;
      labels: string[];
      ingredients: unknown[];
    }[];
  };
};

const SOUP = {
  id: "a1",
  title: "Linsensuppe",
  servings: 4,
  minutes: 45,
  labels: ["vegan"],
  ingredients: [{ id: "i1", amount: 200, unit: "g", name: "rote Linsen" }],
  steps: [{ id: "s1", text: "Linsen kochen." }],
  notes: "",
};

async function savedFile(page: Page): Promise<SavedFile> {
  await expect(page.getByRole("status")).toHaveText("Gespeichert");
  return JSON.parse((await readDataFile(page, FILE)) ?? "") as SavedFile;
}

/** Opens the app. If `fileText` is set, the data folder has this file first. */
async function openWithFolder(page: Page, fileText?: string) {
  await withDataFolder(page);
  await page.goto(releaseUrl("rezepte.html"));
  if (fileText !== undefined) await writeDataFile(page, FILE, fileText);
  await page.getByRole("button", { name: "Ordner wählen …" }).click();
}

function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe("rezepte in Chrome and Edge", () => {
  test("adds a recipe, writes a note, filters by label and keeps all after a reload", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(page, dataFileText("rezepte", 1, { recipes: [SOUP] }));

    await page.getByRole("button", { name: "Neues Rezept" }).click();
    await page.getByLabel("Name").fill("Pfannkuchen");
    await page.getByLabel("Portionen").fill("2");
    await page.getByLabel("Neues Label").fill("süß");
    await page.getByLabel("Neues Label").press("Enter");
    await page.getByLabel("Zutaten").fill("250 ml Milch\n2 Eier\n1 Prise Salz");
    await page.getByLabel("Schritt 1", { exact: true }).fill("Verrühren.");
    await page.getByLabel("Schritt 1", { exact: true }).press("Enter");
    await expect(page.getByLabel("Schritt 2", { exact: true })).toBeFocused();
    await page.keyboard.type("Ausbacken.");
    // Drag "Ausbacken." by its grip onto the upper half of "Verrühren.": it goes before it.
    const grip = page.getByRole("button", { name: "Schritt 2 verschieben" });
    await expect(grip).toHaveCSS("cursor", "grab");
    await grip.dragTo(page.getByLabel("Schritt 1", { exact: true }), {
      targetPosition: { x: 5, y: 2 },
    });
    await expect(page.getByLabel("Schritt 1", { exact: true })).toHaveValue("Ausbacken.");
    await expect(page.getByLabel("Schritt 2", { exact: true })).toHaveValue("Verrühren.");
    await page.getByRole("button", { name: "Speichern" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Pfannkuchen" })).toBeFocused();
    await expect(page.getByText("250 ml")).toBeVisible();
    await page.getByLabel("Notizen").fill("Dünn ausbacken.");

    const saved = await savedFile(page);
    expect(saved).toMatchObject({ app: "rezepte", schemaVersion: 1, savedWith: version });
    expect(saved.data.recipes[1]).toMatchObject({
      title: "Pfannkuchen",
      labels: ["süß"],
      notes: "Dünn ausbacken.",
    });
    expect(saved.data.recipes[1]?.ingredients).toHaveLength(3);

    // The reload keeps the open recipe. The back button shows the list.
    await page.reload();
    await expect(page.getByLabel("Notizen")).toHaveValue("Dünn ausbacken.");
    await page.goBack();
    const filter = page.getByRole("group", { name: "Nach Labels filtern" });
    await filter.getByRole("button", { name: "vegan" }).click();
    await expect(
      page.getByRole("list", { name: "Gefundene Rezepte" }).getByRole("button"),
    ).toHaveText([/Linsensuppe/]);
    expect(pageErrors).toEqual([]);
  });

  test("changes a recipe in its form", async ({ page, pageErrors }) => {
    await openWithFolder(page, dataFileText("rezepte", 1, { recipes: [SOUP] }));

    await page.getByRole("button", { name: "Linsensuppe" }).click();
    await page.getByRole("button", { name: "Bearbeiten" }).click();
    await expect(page.getByLabel("Name")).toBeFocused();
    await page.getByLabel("Name").fill("Rote Linsensuppe");
    // A reload keeps the open form with the change.
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Rezept bearbeiten" })).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("Rote Linsensuppe");
    await page.getByRole("button", { name: "Speichern" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Rote Linsensuppe" })).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.data.recipes.map((recipe) => recipe.title)).toEqual(["Rote Linsensuppe"]);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("rezepte with the AI", () => {
  test("reads a recipe from a text and a PDF file, and saves it after the user checks it", async ({
    page,
    pageErrors,
  }) => {
    const requests = await fakeClaude(
      page,
      {
        status: "recipe",
        message: null,
        recipe: {
          title: "Pfannkuchen",
          servings: 2,
          minutes: 20,
          labels: ["süß"],
          ingredients: [
            { amount: 250, unit: "ml", name: "Milch" },
            { amount: 2, unit: null, name: "Eier" },
          ],
          steps: ["Alles verrühren.", "Dünn ausbacken."],
          notes: null,
        },
      },
      "claude-sonnet-5-5",
    );
    await openWithFolder(page);

    // Without a key, the dialog first asks for the AI setup.
    await page.getByRole("button", { name: "Neues Rezept" }).click();
    await page.getByRole("button", { name: "Mit KI ausfüllen" }).click();
    const read = await setUpAi(page, "Rezept mit KI ausfüllen");

    await read.getByLabel("Text des Rezepts").fill("Pfannkuchen für 2: 1 cup Milch, 2 Eier");
    await read.getByLabel("PDF-Datei").setInputFiles({
      name: "rezept.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF"),
    });
    await expect(read.getByText("rezept.pdf")).toBeVisible();
    await read.getByRole("button", { name: "Rezept lesen" }).click();

    await expect(page.getByRole("heading", { level: 2, name: "Neues Rezept" })).toBeVisible();
    await expect(page.getByText("Von der KI gelesen")).toBeVisible();
    await expect(page.getByText("3.120 Token")).toBeVisible();
    // As for a new recipe without the AI: the cursor is in the name.
    await expect(page.getByLabel("Name")).toBeFocused();
    await expect(page.getByLabel("Zutaten")).toHaveValue("250 ml Milch\n2 Eier");
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("1 cup Milch");
    expect(requests[0]).toContain("JVBERg==");

    // A reload at once after a change keeps the form, the notice and the cost.
    await page.getByLabel("Name").fill("Dünne Pfannkuchen");
    await page.reload();
    await expect(page.getByText("Von der KI gelesen")).toBeVisible();
    await expect(page.getByText("3.120 Token")).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("Dünne Pfannkuchen");
    await expect(page.getByLabel("Zutaten")).toHaveValue("250 ml Milch\n2 Eier");
    expect(requests).toHaveLength(1);

    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Dünne Pfannkuchen" })).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.data.recipes[0]).toMatchObject({ title: "Dünne Pfannkuchen", labels: ["süß"] });
    expect(await readDataFile(page, FILE)).not.toContain("sk-ant-e2e");
    expect(pageErrors).toEqual([]);
  });
});

test.describe("rezepte on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test("shows a recipe with long words without a wide page", async ({ page, pageErrors }) => {
    const long = { ...SOUP, title: "Riesen" + "suppe".repeat(20), labels: ["x".repeat(60)] };
    await openWithFolder(page, dataFileText("rezepte", 1, { recipes: [long] }));

    await expect(page.getByRole("button", { name: "Neues Rezept" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: long.title }).tap();
    await expect(page.getByRole("heading", { level: 2, name: long.title })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: "Bearbeiten" }).tap();
    await expect(page.getByLabel("Name")).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });

  test("answers a question about a recipe with the AI", async ({ page, pageErrors }) => {
    const requests = await fakeClaude(page, {
      answer: "Nimm 100 g rote Linsen.",
      followUps: ["Und die Gewürze?"],
      pageNotes: null,
    });
    await openWithFolder(page, dataFileText("rezepte", 1, { recipes: [SOUP] }));
    await page.getByRole("button", { name: "Linsensuppe" }).click();

    await page.getByRole("button", { name: "Frag die KI" }).click();
    const chat = await setUpAi(page, "Frag die KI");
    await chat
      .getByRole("button", { name: "Wie rechne ich das Rezept auf 2 Portionen um?" })
      .click();
    await expect(chat.getByText("Nimm 100 g rote Linsen.")).toBeVisible();
    await expect(chat.getByRole("button", { name: "Und die Gewürze?" })).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toContain("200 g rote Linsen");
    expect(requests[0]).not.toContain("web_fetch");
    expect(pageErrors).toEqual([]);
  });

  test("keeps the AI dialog narrow with a long file name", async ({ page, pageErrors }) => {
    await fakeClaude(page, { status: "no_recipe", message: null, recipe: null });
    await openWithFolder(page);
    await page.getByRole("button", { name: "Neues Rezept" }).tap();
    await page.getByRole("button", { name: "Mit KI ausfüllen" }).tap();
    const read = await setUpAi(page, "Rezept mit KI ausfüllen");

    const name = `${"Rezepte ".repeat(12)}.pdf`;
    await read
      .getByLabel("PDF-Datei")
      .setInputFiles({ name, mimeType: "application/pdf", buffer: Buffer.from("%PDF") });

    await expect(read.getByText(name)).toBeVisible();
    expect(await read.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });

  test("checks off an ingredient with a tap on its text and keeps it after a reload", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(page, dataFileText("rezepte", 1, { recipes: [SOUP] }));
    await page.getByRole("button", { name: "Linsensuppe" }).tap();

    // The first check must not move the rows: the row of the progress is always there.
    const row = page.getByText("Linsen kochen.");
    const before = await row.boundingBox();
    await page.getByText("rote Linsen").tap();

    await expect(page.getByRole("checkbox", { name: "200 g rote Linsen" })).toBeChecked();
    expect((await row.boundingBox())?.y).toBe(before?.y);
    await expect(page.getByText("1 von 2 abgehakt")).toBeVisible();
    // Only the browser keeps the check. The store waits 500 ms before a save: wait longer.
    await page.waitForTimeout(800);
    await expect(page.getByRole("status")).toHaveText("Gespeichert");
    expect(await readDataFile(page, FILE)).toBe(dataFileText("rezepte", 1, { recipes: [SOUP] }));
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "200 g rote Linsen" })).toBeChecked();
    await page.getByRole("button", { name: "Zurücksetzen" }).tap();
    await expect(page.getByRole("checkbox", { name: "200 g rote Linsen" })).not.toBeChecked();
    expect(pageErrors).toEqual([]);
  });
});
