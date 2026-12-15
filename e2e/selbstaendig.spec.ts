import { expect, type Page } from "@playwright/test";
import {
  dataFileText,
  FOLDER_NAME,
  listApps,
  readDataFile,
  releaseUrl,
  test,
  withDataFolder,
  writeDataFile,
} from "./helpers.ts";

const app = listApps().find((candidate) => candidate.name === "selbstaendig");
if (!app) throw new Error("App selbstaendig is missing.");
const version = app.version;
const FILE = "selbstaendig/selbstaendig.json";

type DocumentLink = {
  id: string;
  title: string;
  link: string;
  note: string;
  /** Only in the saved file: the files of the tests are of schema version 4, without it. */
  cloudFile?: {
    service: string;
    fileId: string;
    folder: string;
    fileName: string;
    found: boolean;
    checkedAt: string;
  } | null;
};
type Earlier = {
  id: string;
  value: string;
  validFrom: string | null;
  note: string;
  documents: DocumentLink[];
};
type Fact = {
  id: string;
  label: string;
  value: string;
  validFrom: string | null;
  note: string;
  documents: DocumentLink[];
  earlier: Earlier[];
};
type EarlierState = { id: string; validFrom: string | null; facts: Fact[] };
type Group = {
  id: string;
  title: string;
  validFrom: string | null;
  facts: Fact[];
  earlier: EarlierState[];
};
type Contact = {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  note: string;
  reference: boolean;
};
type Client = Group & { contacts: Contact[]; documents: DocumentLink[] };
type Project = {
  id: string;
  title: string;
  clientId: string | null;
  platformId: string | null;
  start: string | null;
  end: string | null;
  role: string;
  description: string;
  tech: string;
  documents: DocumentLink[];
};
type Step = { id: string; kind: string; day: string; note: string; documents: DocumentLink[] };
type Application = {
  id: string;
  title: string;
  company: string;
  platformId: string | null;
  rate: string;
  note: string;
  steps: Step[];
  contacts: Contact[];
};
type SavedFile = {
  app: string;
  schemaVersion: number;
  savedWith: string;
  data: {
    groups: Group[];
    clients: Client[];
    platforms: Client[];
    projects: Project[];
    applications: Application[];
  };
};

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const businessFile = (
  groups: Group[],
  clients: Client[] = [],
  platforms: Client[] = [],
  projects: Project[] = [],
  applications: Application[] = [],
) => dataFileText("selbstaendig", 4, { groups, clients, platforms, projects, applications });

async function savedFile(page: Page): Promise<SavedFile> {
  await expect(page.getByRole("status")).toHaveText("Gespeichert");
  return JSON.parse((await readDataFile(page, FILE)) ?? "") as SavedFile;
}

function savedFact(file: SavedFile, label: string): Fact | undefined {
  return file.data.groups.flatMap((group) => group.facts).find((item) => item.label === label);
}

/** Opens the app. If `fileText` is set, the data folder has this file first. */
async function openWithFolder(page: Page, fileText?: string) {
  await withDataFolder(page);
  await page.goto(releaseUrl("selbstaendig.html"));
  if (fileText !== undefined) await writeDataFile(page, FILE, fileText);
  await page.getByRole("button", { name: "Ordner wählen …" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Stammdaten" })).toBeVisible();
}

/** Opens the closed group `title`: the app shows each group closed first. */
async function openGroup(page: Page, title: string) {
  await page
    .getByRole("group", { name: title, exact: true })
    .getByRole("button", { expanded: false })
    .click();
}

/** Clicks on an item in the menu of the open group `title`. */
async function pickInMenu(page: Page, title: string, item: string) {
  await page.getByRole("button", { name: `Mehr zu ${title}` }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe("selbstaendig in Chrome and Edge", () => {
  test("fills in the preset facts, keeps them after a reload and saves them in the data folder", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(page);

    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    await expect(page.getByText("0 von 18 Angaben eingetragen")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Stammdaten" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeHidden();
    await openGroup(page, "Steuer");
    await page.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }).click();
    const dialog = page.getByRole("dialog", { name: "Angabe bearbeiten" });
    await dialog.getByLabel("Wert", { exact: true }).fill("DE123456789");
    await dialog.getByLabel("Gilt seit (optional)").fill("2024-01-23");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const tax = page.getByRole("group", { name: "Steuer", exact: true });
    await expect(tax.getByText("DE123456789")).toBeVisible();
    await expect(tax.getByText("seit 23.01.2024")).toBeVisible();
    // The dialog of the fact adds its first document.
    await tax.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }).click();
    await dialog.getByRole("button", { name: "Dokument oder Link" }).click();
    await dialog.getByLabel("Link zum Dokument").fill("https://www.bzst.de/");
    await dialog.getByLabel("Name des Dokuments").fill("Bescheid");
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await tax.getByRole("button", { name: "Umsatzsteuer-ID: 1 Link" }).click();
    await expect(tax.getByRole("link", { name: "Bescheid" })).toBeVisible();
    await expect(page.getByText("1 von 18 Angaben eingetragen")).toBeVisible();
    const saved = await savedFile(page);
    expect(saved).toMatchObject({ app: "selbstaendig", schemaVersion: 7, savedWith: version });
    expect(savedFact(saved, "Umsatzsteuer-ID")).toMatchObject({
      value: "DE123456789",
      validFrom: "2024-01-23",
      documents: [{ title: "Bescheid", link: "https://www.bzst.de/", note: "" }],
    });

    await page.reload();

    // The closed group shows how many facts it has and how many have no value, but no value.
    await expect(tax.getByText("DE123456789")).toBeHidden();
    await expect(tax.getByText("1 offen")).toBeVisible();
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID kopieren" })).toBeHidden();
    await openGroup(page, "Steuer");
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID kopieren" })).toBeVisible();
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeVisible();
    await expect(tax.getByRole("link", { name: "Bescheid" })).toBeHidden();
    await tax.getByRole("button", { name: "Umsatzsteuer-ID: 1 Link" }).click();
    await expect(tax.getByRole("link", { name: "Bescheid" })).toHaveAttribute(
      "href",
      "https://www.bzst.de/",
    );
    expect(pageErrors).toEqual([]);
  });

  test("keeps the old address in the history after a move", async ({ page, pageErrors }) => {
    await openWithFolder(
      page,
      businessFile([
        {
          id: "g1",
          title: "Adresse",
          validFrom: null,
          earlier: [],
          facts: [
            fact("a1", "Wohnadresse", "Alte Gasse 2\n54321 Altstadt", {
              documents: [
                {
                  id: "d1",
                  title: "Alter Mietvertrag",
                  link: "https://example.com/alter-mietvertrag",
                  note: "",
                },
              ],
            }),
          ],
        },
      ]),
    );

    await openGroup(page, "Adresse");
    await page.getByRole("button", { name: "Wohnadresse bearbeiten" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Wert", { exact: true }).fill("Neue Straße 7\n12345 Musterstadt");
    await dialog.getByLabel("Alten Wert als früheren Wert behalten").check();
    await dialog.getByLabel("Gilt seit (optional)").fill("2026-09-01");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const card = page.getByRole("group", { name: "Adresse" });
    await expect(card.getByText("Neue Straße 7")).toBeVisible();
    await expect(card.getByText("seit 01.09.2026")).toBeVisible();
    const history = card.getByRole("button", { name: "Wohnadresse: 1 früherer Wert" });
    await expect(history).toHaveCSS("cursor", "pointer");
    await history.click();
    const earlier = card.getByRole("list", { name: "Frühere Werte: Wohnadresse" });
    await expect(earlier).toContainText("bis 01.09.2026");
    await expect(earlier).toContainText("Alte Gasse 2");
    // The old value keeps its document. The new value has none. The user adds a note later.
    await expect(earlier.getByRole("link", { name: "Alter Mietvertrag" })).toHaveAttribute(
      "href",
      "https://example.com/alter-mietvertrag",
    );
    await earlier
      .getByRole("button", { name: /^Früheren Wert Alte Gasse 2[^]* bearbeiten$/ })
      .click();
    const earlierDialog = page.getByRole("dialog", { name: "Früheren Wert bearbeiten" });
    await earlierDialog.getByLabel("Notiz (optional)").fill("Mietvertrag bis 2026");
    await earlierDialog.getByRole("button", { name: "Speichern" }).click();
    await expect(earlier).toContainText("Mietvertrag bis 2026");
    // The open group grew by the new lines and the history. It must not cut them off.
    // The first region is the content of the card. The second is the history of the group.
    const cut = await card
      .getByRole("region")
      .first()
      .evaluate((region) => region.scrollHeight - region.clientHeight);
    expect(cut).toBeLessThanOrEqual(0);
    const saved = await savedFile(page);
    expect(savedFact(saved, "Wohnadresse")).toMatchObject({
      value: "Neue Straße 7\n12345 Musterstadt",
      validFrom: "2026-09-01",
      documents: [],
      earlier: [
        {
          value: "Alte Gasse 2\n54321 Altstadt",
          validFrom: null,
          note: "Mietvertrag bis 2026",
          documents: [{ id: "d1", title: "Alter Mietvertrag" }],
        },
      ],
    });
    expect(pageErrors).toEqual([]);
  });

  test("keeps the whole entry as an earlier state after a change of the tax office", async ({
    page,
    pageErrors,
  }) => {
    const office: Group = {
      id: "g1",
      title: "Finanzamt",
      validFrom: null,
      earlier: [],
      facts: [
        fact("o1", "Name", "Finanzamt Altstadt"),
        fact("o2", "IBAN", "DE02120300000000202051"),
      ],
    };
    await openWithFolder(page, businessFile([office]));

    await openGroup(page, "Finanzamt");
    const card = page.getByRole("group", { name: "Finanzamt" });
    await pickInMenu(page, "Finanzamt", "Wechsel eintragen");
    const dialog = page.getByRole("dialog", { name: "Wechsel eintragen" });
    await dialog.getByLabel("Neu seit (optional)").fill("2026-10-27");
    await dialog.getByRole("button", { name: "Wechsel eintragen" }).click();
    await card.getByRole("button", { name: "Name bearbeiten" }).click();
    await page.getByLabel("Wert", { exact: true }).fill("Finanzamt Musterstadt");
    await page.getByRole("button", { name: "Speichern" }).click();

    const saved = await savedFile(page);
    expect(saved.data.groups[0]).toMatchObject({
      validFrom: "2026-10-27",
      facts: [
        { label: "Name", value: "Finanzamt Musterstadt" },
        { label: "IBAN", value: "" },
      ],
      earlier: [{ validFrom: null, facts: office.facts }],
    });

    // The earlier state is still there after a reload, with all its facts.
    await page.reload();
    await openGroup(page, "Finanzamt");
    const history = card.getByRole("list", { name: "Verlauf" });
    await expect(history).toContainText("seit 27.10.2026");
    const earlier = history.getByRole("button", { name: /^bis 27.10.2026/ });
    await expect(earlier).toContainText("Finanzamt Altstadt");
    await expect(earlier).toHaveCSS("cursor", "pointer");
    await earlier.click();
    await expect(history.getByText("Finanzamt Altstadt")).toBeVisible();
    await expect(history.getByText("DE02 1203 0000 0000 2020 51")).toBeVisible();
    // The open group grew by the history. It must not cut it off. The first region is the content
    // of the card, the second is the history. The group opened a moment ago: wait for its end.
    await expect
      .poll(() =>
        card
          .getByRole("region")
          .first()
          .evaluate((region) => region.scrollHeight - region.clientHeight),
      )
      .toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });

  test("loads a file of schema version 1 and keeps a backup of it", async ({
    page,
    pageErrors,
  }) => {
    // In version 1, a fact had one link, and an earlier value had no link and no note.
    const v1Earlier = { id: "e1", value: "257/999/11111", validFrom: null };
    const v1Fact = {
      id: "t1",
      label: "Steuernummer",
      value: "257/123/45678",
      validFrom: null,
      link: "https://example.com/bescheid",
      note: "",
      earlier: [v1Earlier],
    };
    const v1Data = {
      groups: [{ id: "g1", title: "Steuer", facts: [v1Fact] }],
      clients: [{ id: "c1", title: "Muster GmbH", facts: [], contacts: [], documents: [] }],
      platforms: [],
      projects: [],
    };
    const v1Text = dataFileText("selbstaendig", 1, v1Data);
    await openWithFolder(page, v1Text);

    await openGroup(page, "Steuer");
    await expect(page.getByText("257/123/45678")).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.schemaVersion).toBe(7);
    expect(saved.data.applications).toEqual([]);
    expect(saved.data.groups[0]).toEqual({
      id: "g1",
      title: "Steuer",
      validFrom: null,
      earlier: [],
      facts: [
        {
          id: "t1",
          label: "Steuernummer",
          value: "257/123/45678",
          validFrom: null,
          note: "",
          // The link of the old versions is a document without a name of its own.
          documents: [
            {
              id: "doc-t1",
              title: "Dokument",
              link: "https://example.com/bescheid",
              note: "",
              cloudFile: null,
            },
          ],
          earlier: [{ ...v1Earlier, note: "", documents: [] }],
        },
      ],
    });
    expect(saved.data.clients[0]).toEqual({ ...v1Data.clients[0], validFrom: null, earlier: [] });
    expect(await readDataFile(page, "selbstaendig/selbstaendig.backup-v1.json")).toBe(v1Text);
    expect(pageErrors).toEqual([]);
  });

  test("copies an IBAN without spaces", async ({ page, context, pageErrors }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openWithFolder(
      page,
      businessFile([
        {
          id: "g1",
          title: "Geschäftskonto",
          validFrom: null,
          earlier: [],
          facts: [fact("i1", "IBAN", "DE02120300000000202051")],
        },
      ]),
    );

    await openGroup(page, "Geschäftskonto");
    await expect(page.getByText("DE02 1203 0000 0000 2020 51")).toBeVisible();
    await page.getByRole("button", { name: "IBAN kopieren" }).click();

    await expect(page.getByRole("button", { name: "IBAN kopiert" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "DE02120300000000202051",
    );
    expect(pageErrors).toEqual([]);
  });

  test("opens the dialog of a row with a click anywhere on it", async ({
    page,
    context,
    pageErrors,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const letter = { id: "d1", title: "Bescheid", link: "https://1drv.ms/b/c/neu", note: "" };
    await openWithFolder(
      page,
      businessFile([
        {
          id: "g1",
          title: "Steuer",
          validFrom: null,
          earlier: [],
          facts: [
            fact("t1", "Steuernummer", "257/123/45678", {
              documents: [letter],
              earlier: [
                { id: "e1", value: "257/999/11111", validFrom: null, note: "", documents: [] },
              ],
            }),
          ],
        },
      ]),
    );
    const card = page.getByRole("group", { name: "Steuer", exact: true });
    await openGroup(page, "Steuer");
    await card.getByRole("button", { name: "Steuernummer: 1 Dokument" }).click();
    await card.getByRole("button", { name: "Steuernummer: 1 früherer Wert" }).click();
    // The pencil covers the row. A click goes to the element that is on top of the place.
    const clickOn = (text: string) => card.getByText(text, { exact: true }).click({ force: true });
    const close = async () => {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    };

    await clickOn("Steuernummer");
    await expect(page.getByRole("dialog", { name: "Angabe bearbeiten" })).toBeVisible();
    await close();
    // The row of a document opens nothing: a finger that misses the link must not open the dialog.
    const documents = card.getByRole("list", { name: "Dokumente: Steuernummer" });
    await documents.getByRole("listitem").click({ position: { x: 12, y: 12 } });
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await documents.getByRole("button", { name: "Dokument Bescheid bearbeiten" }).click();
    await expect(page.getByRole("dialog", { name: "Dokument bearbeiten" })).toBeVisible();
    await close();
    await clickOn("257/999/11111");
    await expect(page.getByRole("dialog", { name: "Früheren Wert bearbeiten" })).toBeVisible();
    await close();

    // The other controls of the row keep their own task.
    await card.getByRole("button", { name: "Steuernummer kopieren" }).click();
    await expect(card.getByRole("button", { name: "Steuernummer kopiert" })).toBeVisible();
    await card.getByRole("button", { name: "Steuernummer: 1 früherer Wert" }).click();
    await expect(card.getByText("257/999/11111", { exact: true })).toBeHidden();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("adds a group with a fact", async ({ page }) => {
    await openWithFolder(page);

    await page.getByRole("button", { name: "Gruppe hinzufügen" }).click();
    await page.getByLabel("Name der Gruppe").fill("Versicherungen");
    await page.getByRole("button", { name: "Speichern" }).click();
    await page.getByRole("button", { name: "Angabe zu Versicherungen hinzufügen" }).click();
    await page.getByLabel("Bezeichnung").fill("Berufshaftpflicht");
    await page.getByLabel("Wert", { exact: true }).fill("Musterversicherung, Nr. 12345");
    await page.getByRole("button", { name: "Speichern" }).click();

    await expect(
      page
        .getByRole("group", { name: "Versicherungen" })
        .getByText("Musterversicherung, Nr. 12345"),
    ).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.data.groups.at(-1)).toMatchObject({
      title: "Versicherungen",
      facts: [{ label: "Berufshaftpflicht", value: "Musterversicherung, Nr. 12345" }],
    });
  });

  test("renames and removes a group with its menu", async ({ page, pageErrors }) => {
    await openWithFolder(page);
    await openGroup(page, "Kreditkarte");

    await pickInMenu(page, "Kreditkarte", "Umbenennen");
    const name = page.getByLabel("Name der Gruppe");
    await expect(name).toBeFocused();
    await name.fill("Firmenkarte");
    await page.getByRole("button", { name: "Speichern" }).click();
    await expect(page.getByRole("group", { name: "Firmenkarte" })).toBeVisible();

    // A tap next to the open menu only closes it: the row below it opens no dialog.
    const card = page.getByRole("group", { name: "Firmenkarte" });
    const row = await card.getByText("Noch nicht eingetragen").last().boundingBox();
    await page.getByRole("button", { name: "Mehr zu Firmenkarte" }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    // Radix listens for this click some milliseconds after the menu opens. A test can be faster.
    await expect(async () => {
      if ((await page.getByRole("menu").count()) === 0) return;
      await page.mouse.click((row?.x ?? 0) + 5, (row?.y ?? 0) + 5);
      await expect(page.getByRole("menu")).toHaveCount(0, { timeout: 500 });
    }).toPass();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // A new earlier state is below the facts: the page scrolls to it.
    await page.setViewportSize({ width: 360, height: 640 });
    await pickInMenu(page, "Firmenkarte", "Früheren Stand nachtragen");
    await expect(card.getByRole("button", { name: "Früher", exact: true })).toBeInViewport();

    page.on("dialog", (question) => void question.accept());
    await pickInMenu(page, "Firmenkarte", "Löschen");
    await expect(page.getByRole("group", { name: "Firmenkarte" })).toHaveCount(0);
    // The page reacts again after the menu and the dialogs.
    await openGroup(page, "Steuer");
    await expect(page.getByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig: the clients", () => {
  test("adds a client in the tab Kunden and shows it again after a reload", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(
      page,
      businessFile(
        [
          {
            id: "g1",
            title: "Steuer",
            validFrom: null,
            earlier: [],
            facts: [fact("t1", "Steuernummer", "257/123/45678")],
          },
        ],
        [
          {
            id: "c1",
            title: "Muster GmbH",
            validFrom: null,
            earlier: [],
            facts: [fact("c1a", "Ort", "Köln")],
            contacts: [],
            documents: [],
          },
        ],
      ),
    );

    await page.getByRole("tab", { name: "Kunden" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Kunden" })).toBeVisible();
    const first = page.getByRole("group", { name: "Muster GmbH", exact: true });
    // A closed client shows the number of its facts, but no value.
    await expect(first.getByText("Köln")).toBeHidden();
    await expect(first.getByText(/^\d+ Angaben?$/)).toBeVisible();
    await expect(page.getByRole("group", { name: "Steuer", exact: true })).toBeHidden();

    await page.getByRole("button", { name: "Kunden hinzufügen" }).click();
    await page.getByLabel("Name des Kunden").fill("Beispiel AG");
    await page.getByRole("button", { name: "Speichern" }).click();
    await page.getByRole("button", { name: "Angabe zu Beispiel AG hinzufügen" }).click();
    await page.getByLabel("Bezeichnung").fill("Zeitraum");
    await page.getByLabel("Wert", { exact: true }).fill("seit 01.01.2025");
    await page.getByRole("button", { name: "Speichern" }).click();
    await page.getByRole("button", { name: "Kontakt zu Beispiel AG hinzufügen" }).click();
    const contact = page.getByRole("dialog", { name: "Neuer Kontakt" });
    await contact.getByLabel("Name").fill("Anna Beispiel");
    await contact.getByLabel("E-Mail (optional)").fill("anna@example.com");
    await contact.getByLabel("Referenz").check();
    await contact.getByRole("button", { name: "Speichern" }).click();

    const saved = await savedFile(page);
    expect(saved.data.clients.map((client) => client.title)).toEqual([
      "Muster GmbH",
      "Beispiel AG",
    ]);
    expect(saved.data.clients[1]?.facts).toMatchObject([
      { label: "Zeitraum", value: "seit 01.01.2025" },
    ]);
    expect(saved.data.clients[1]?.contacts).toMatchObject([
      { name: "Anna Beispiel", email: "anna@example.com", phone: "", reference: true },
    ]);
    expect(saved.data.groups.map((group) => group.title)).toEqual(["Steuer"]);

    await page.reload();
    await page.getByRole("tab", { name: "Kunden" }).click();

    const second = page.getByRole("group", { name: "Beispiel AG", exact: true });
    await expect(second.getByText("1 Angabe", { exact: true })).toBeVisible();
    await openGroup(page, "Beispiel AG");
    await expect(second.getByText("seit 01.01.2025")).toBeVisible();
    await expect(second.getByRole("button", { name: "Zeitraum kopieren" })).toBeVisible();
    const people = second.getByRole("list", { name: "Kontakte" });
    await expect(people.getByText("Referenz")).toBeVisible();
    await expect(people.getByRole("link", { name: "anna@example.com" })).toHaveAttribute(
      "href",
      "mailto:anna@example.com",
    );
    await expect(second.getByRole("button", { name: "Zeitraum bearbeiten" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig: the platforms", () => {
  test("shows a platform with its contact in the tab Plattformen, and adds a second one", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(
      page,
      businessFile(
        [],
        [],
        [
          {
            id: "p1",
            title: "Muster Vermittlung",
            validFrom: null,
            earlier: [],
            facts: [fact("p1a", "Gebühr", "5 % der Umsätze")],
            contacts: [
              {
                id: "k1",
                name: "Ben Muster",
                role: "Account Manager",
                email: "ben@example.com",
                phone: "0211 123456",
                note: "",
                reference: false,
              },
            ],
            documents: [],
          },
        ],
      ),
    );

    await page.getByRole("tab", { name: "Plattformen" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Plattformen" })).toBeVisible();
    const agency = page.getByRole("group", { name: "Muster Vermittlung", exact: true });
    await expect(agency.getByText("5 % der Umsätze")).toBeHidden();
    await openGroup(page, "Muster Vermittlung");
    await expect(agency.getByText("5 % der Umsätze")).toBeVisible();
    await expect(agency.getByText("Account Manager")).toBeVisible();
    await expect(agency.getByRole("link", { name: "0211 123456" })).toHaveAttribute(
      "href",
      "tel:0211123456",
    );

    await page.getByRole("button", { name: "Plattform hinzufügen" }).click();
    await page.getByLabel("Name der Plattform").fill("Beispiel Portal");
    await page.getByRole("button", { name: "Speichern" }).click();

    const saved = await savedFile(page);
    expect(saved.data.platforms.map((platform) => platform.title)).toEqual([
      "Muster Vermittlung",
      "Beispiel Portal",
    ]);
    expect(saved.data.platforms[1]).toMatchObject({ facts: [], contacts: [], documents: [] });
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig: the projects", () => {
  test("adds a project, opens the page of its client and comes back with the browser", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(
      page,
      businessFile(
        [],
        [
          {
            id: "c1",
            title: "Muster GmbH",
            validFrom: null,
            earlier: [],
            facts: [fact("c1a", "Ort", "Köln")],
            contacts: [],
            documents: [],
          },
        ],
        [],
        [
          {
            id: "p1",
            title: "ID-Graph",
            clientId: "c1",
            platformId: null,
            start: "2024-02-01",
            end: "2024-12-31",
            role: "Data Engineer",
            description: "",
            tech: "",
            documents: [],
          },
        ],
      ),
    );

    await page.getByRole("tab", { name: "Projekte" }).click();
    const old = page.getByRole("group", { name: "ID-Graph", exact: true });
    await expect(old.getByText("Muster GmbH · 02/2024 – 12/2024 · 11 Monate")).toBeVisible();

    await page.getByRole("button", { name: "Projekt hinzufügen" }).click();
    const dialog = page.getByRole("dialog", { name: "Neues Projekt" });
    await dialog.getByLabel("Titel").fill("Videoplattform");
    await dialog.getByLabel("Kunde").selectOption("Muster GmbH");
    await dialog.getByLabel("Beginn").fill("2025-01-01");
    await dialog.getByLabel("Inhalt").fill("Backend und Web.");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const added = page.getByRole("group", { name: "Videoplattform", exact: true });
    await expect(added.getByText("läuft")).toBeVisible();
    await expect(added.getByText("Backend und Web.")).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.data.projects[1]).toMatchObject({
      title: "Videoplattform",
      clientId: "c1",
      platformId: null,
      start: "2025-01-01",
      end: null,
    });

    await page
      .getByRole("button", { name: "Dokument oder Link zu Videoplattform hinzufügen" })
      .click();
    const document = page.getByRole("dialog", { name: "Dokument oder Link hinzufügen" });
    await document.getByLabel("Name").fill("Projektvertrag");
    await document.getByLabel("Link").fill("https://1drv.ms/b/c/abc");
    await document.getByRole("button", { name: "Speichern" }).click();
    const contract = added.getByRole("link", { name: "Projektvertrag" });
    await expect(contract).toHaveAttribute("href", "https://1drv.ms/b/c/abc");
    await expect(contract).toHaveAttribute("target", "_blank");
    // The logo tells OneDrive: no line names it.
    await expect(added.getByText("OneDrive", { exact: true })).toHaveCount(0);
    expect((await savedFile(page)).data.projects[1]?.documents).toMatchObject([
      { title: "Projektvertrag", link: "https://1drv.ms/b/c/abc", note: "" },
    ]);

    await added.getByRole("button", { name: "Muster GmbH" }).click();
    await expect(page).toHaveURL(/#c1$/);
    await expect(page.getByRole("tab", { name: "Projekte" })).toBeHidden();
    const client = page.getByRole("group", { name: "Muster GmbH", exact: true });
    await expect(client.getByText("Köln")).toBeVisible();
    const links = client.getByRole("list", { name: "Projekte" });
    await expect(links.getByRole("button")).toHaveText(["Videoplattform", "ID-Graph"]);

    await page.reload();
    await expect(client.getByText("Köln")).toBeVisible();
    await expect(page.getByRole("button", { name: "Kunden", exact: true })).toBeVisible();

    await page.goBack();
    await expect(page.getByRole("tab", { name: "Stammdaten" })).toBeVisible();
    await page.goForward();
    await expect(client.getByText("Köln")).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig: the applications", () => {
  test("adds an application with the sent document, adds a step and shows it after a reload", async ({
    page,
    pageErrors,
  }) => {
    const platform: Client = {
      id: "a1",
      title: "Muster Vermittlung",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    };
    await openWithFolder(page, businessFile([], [], [platform]));

    await page.getByRole("tab", { name: "Bewerbungen" }).click();
    await expect(page.getByText("Noch keine Bewerbungen. Füge die erste hinzu.")).toBeVisible();
    await page.getByRole("button", { name: "Bewerbung hinzufügen" }).click();
    const dialog = page.getByRole("dialog", { name: "Neue Bewerbung" });
    await dialog.getByLabel("Titel").fill("Data Engineer");
    await dialog.getByLabel("Firma (optional)").fill("Muster AG");
    await dialog.getByLabel("Vermittler").selectOption("Muster Vermittlung");
    await dialog.getByLabel("Tag").fill("2026-11-02");
    await dialog.getByLabel("Link zum Dokument").fill("https://1drv.ms/b/c/profil");
    await dialog.getByLabel("Name des Dokuments").fill("Profil für die Vermittlung");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const card = page.getByRole("group", { name: "Data Engineer", exact: true });
    const steps = card.getByRole("list", { name: "Verlauf: Data Engineer" });
    await expect(steps.getByText("02.11.2026")).toBeVisible();
    await expect(steps.getByRole("link", { name: "Profil für die Vermittlung" })).toHaveAttribute(
      "href",
      "https://1drv.ms/b/c/profil",
    );

    await card.getByRole("button", { name: "Schritt zu Data Engineer hinzufügen" }).click();
    const stepDialog = page.getByRole("dialog", { name: "Neuer Schritt" });
    await expect(stepDialog.getByLabel("Was ist passiert?")).toHaveValue("presented");
    await stepDialog.getByLabel("Tag").fill("2026-11-05");
    await stepDialog.getByLabel("Link zum Dokument").fill("https://1drv.ms/b/c/kunde");
    await stepDialog.getByLabel("Name des Dokuments").fill("Profil für den Kunden");
    await stepDialog.getByRole("button", { name: "Speichern" }).click();
    await expect(steps.getByRole("listitem").first()).toContainText("Beim Kunden vorgestellt");

    const saved = await savedFile(page);
    expect(saved.data.applications).toMatchObject([
      {
        title: "Data Engineer",
        company: "Muster AG",
        platformId: "a1",
        steps: [
          {
            kind: "applied",
            day: "2026-11-02",
            documents: [
              { title: "Profil für die Vermittlung", link: "https://1drv.ms/b/c/profil" },
            ],
          },
          {
            kind: "presented",
            day: "2026-11-05",
            documents: [{ title: "Profil für den Kunden", link: "https://1drv.ms/b/c/kunde" }],
          },
        ],
        contacts: [],
      },
    ]);

    // After a reload the card is closed: it shows the status, the company and the platform.
    await page.reload();
    await page.getByRole("tab", { name: "Bewerbungen" }).click();
    await expect(card.getByText("Beim Kunden vorgestellt")).toBeVisible();
    await expect(card.getByText(/^Muster AG · über Muster Vermittlung · /)).toBeVisible();

    // The own page of the application stays over a reload, and the browser goes back.
    await card.getByRole("button", { expanded: false }).click();
    await card.getByRole("button", { name: "Seite von Data Engineer öffnen" }).click();
    await expect(page.getByRole("tab", { name: "Bewerbungen" })).toBeHidden();
    await page.reload();
    await expect(steps.getByRole("link", { name: "Profil für den Kunden" })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("tab", { name: "Bewerbungen" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });

  test("loads a file of schema version 3 and keeps a backup of it", async ({ page }) => {
    const v3Data = { groups: [], clients: [], platforms: [], projects: [] };
    const v3Text = dataFileText("selbstaendig", 3, v3Data);
    await openWithFolder(page, v3Text);

    await page.getByRole("tab", { name: "Bewerbungen" }).click();
    await expect(page.getByText("Noch keine Bewerbungen. Füge die erste hinzu.")).toBeVisible();
    const saved = await savedFile(page);
    expect(saved.schemaVersion).toBe(7);
    expect(saved.data).toEqual({ ...v3Data, applications: [] });
    expect(await readDataFile(page, "selbstaendig/selbstaendig.backup-v3.json")).toBe(v3Text);
  });
});

test.describe("selbstaendig: a document from OneDrive", () => {
  test("picks a file in OneDrive after the login in a window of its own, checks it and uploads one", async ({
    page,
    context,
    pageErrors,
  }) => {
    // The tests have no internet. These fakes stand for the Microsoft login and for OneDrive.
    const cors = { "access-control-allow-origin": "*" };
    const tokenForms: Record<string, string>[] = [];
    const scopes: string[] = [];
    const uploads: { url: string; type: string | null; size: number }[] = [];
    const graphItem = (id: string, name: string, kind: "folder" | "file", folder = "") => ({
      id,
      name,
      webUrl: `https://onedrive.live.com?cid=E2E&id=${id}`,
      [kind]: {},
      parentReference: { path: `/drive/root:${folder}` },
    });
    await context.route(
      "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?**",
      (route) => {
        const url = new URL(route.request().url());
        scopes.push(url.searchParams.get("scope") ?? "");
        const back = new URL(url.searchParams.get("redirect_uri") ?? "");
        back.searchParams.set("code", "e2e-code");
        back.searchParams.set("state", url.searchParams.get("state") ?? "");
        return route.fulfill({ status: 302, headers: { location: back.href } });
      },
    );
    await context.route("https://login.microsoftonline.com/common/oauth2/v2.0/token", (route) => {
      tokenForms.push(Object.fromEntries(new URLSearchParams(route.request().postData() ?? "")));
      return route.fulfill({
        headers: cors,
        json: { access_token: "e2e-access", refresh_token: "e2e-refresh", expires_in: 3600 },
      });
    });
    await context.route("https://graph.microsoft.com/v1.0/me/drive/**", (route) => {
      const url = decodeURIComponent(route.request().url());
      // An upload goes into the app folder, and OneDrive renames a file with a name that is there.
      if (route.request().method() === "PUT") {
        uploads.push({
          url,
          type: route.request().headers()["content-type"] ?? null,
          size: route.request().postDataBuffer()?.length ?? 0,
        });
        return route.fulfill({
          status: 201,
          headers: cors,
          json: graphItem(
            "E2E!s9",
            "Brief 1.pdf",
            "file",
            "/Apps/Pocket Apps/selbstaendig/Dokumente",
          ),
        });
      }
      // The check asks for the file by its ID: the user moved and renamed it after the pick.
      if (url.includes("/items/E2E!s2?")) {
        return route.fulfill({
          headers: cors,
          json: graphItem("E2E!s2", "Rahmenvertrag 2026 final.pdf", "file", "/Archiv"),
        });
      }
      const value = url.includes("/root/children")
        ? [graphItem("E2E!s1", "Dokumente", "folder")]
        : url.includes("/items/E2E!s1/children")
          ? [graphItem("E2E!s2", "Rahmenvertrag 2026.pdf", "file", "/Dokumente")]
          : [];
      return route.fulfill({ headers: cors, json: { value } });
    });
    const client: Client = {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    };
    await openWithFolder(page, businessFile([], [client]));

    await page.getByRole("tab", { name: "Kunden" }).click();
    await openGroup(page, "Muster GmbH");
    await page
      .getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Dokument oder Link hinzufügen" });
    await dialog.getByRole("button", { name: "Aus OneDrive wählen" }).click();

    // The login runs in a window of its own: the start page gets the tokens and closes it.
    const picker = page.getByRole("dialog", { name: "Aus OneDrive wählen" });
    const loginWindow = page.waitForEvent("popup");
    await picker.getByRole("button", { name: "Bei OneDrive anmelden" }).click();
    const popup = await loginWindow;
    if (!popup.isClosed()) await popup.waitForEvent("close");
    // One click gives both logins in the window, one after the other: to read the files, and to
    // write into the app folder. Microsoft refuses both scopes in one login.
    const login = expect.objectContaining({
      grant_type: "authorization_code",
      code: "e2e-code",
      redirect_uri: releaseUrl(""),
    });
    expect(tokenForms).toEqual([login, login]);
    expect(scopes).toEqual([
      "Files.Read offline_access",
      "Files.ReadWrite.AppFolder offline_access",
    ]);
    // The user is back in the window of the app.
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));

    await picker.getByRole("button", { name: "Ordner: Dokumente" }).click();
    await picker.getByRole("button", { name: "Datei: Rahmenvertrag 2026.pdf" }).click();
    await expect(picker).toBeHidden();
    // The name and the link come from OneDrive: the form shows the file, not the fields.
    await expect(
      dialog.getByRole("group", { name: "Datei in OneDrive: Rahmenvertrag 2026" }),
    ).toContainText("Rahmenvertrag 2026.pdf in /Dokumente");
    await expect(dialog.getByLabel("Link", { exact: true })).toHaveCount(0);
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const card = page.getByRole("group", { name: "Muster GmbH", exact: true });
    await expect(card.getByRole("link", { name: "Rahmenvertrag 2026" })).toBeVisible();
    // The logo tells OneDrive; the folder shows at once on hover.
    await card.getByRole("link", { name: "Rahmenvertrag 2026" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("/Dokumente");
    const saved = await savedFile(page);
    expect(saved.data.clients[0]?.documents).toMatchObject([
      {
        title: "Rahmenvertrag 2026",
        link: "https://onedrive.live.com?cid=E2E&id=E2E!s2",
        cloudFile: {
          service: "onedrive",
          folder: "/Dokumente",
          fileName: "Rahmenvertrag 2026.pdf",
          found: true,
        },
      },
    ]);

    // The check of the card finds the file by its ID, also after a move and a new name.
    await card.getByRole("button", { name: "Dokumente von Muster GmbH prüfen" }).click();
    const check = page.getByRole("dialog", { name: "Dokumente prüfen" });
    await expect(check.getByText("1 Dokument geprüft. Alle Dateien sind da.")).toBeVisible();
    await expect(check.getByRole("list", { name: "Verschoben oder umbenannt" })).toContainText(
      "Die Datei heißt jetzt Rahmenvertrag 2026 final.pdf. Sie liegt jetzt in /Archiv.",
    );
    await check.getByRole("button", { name: "Schließen" }).click();
    await card.getByRole("link", { name: "Rahmenvertrag 2026" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("/Archiv");
    const checked = await savedFile(page);
    expect(checked.data.clients[0]?.documents[0]).toMatchObject({
      cloudFile: {
        service: "onedrive",
        folder: "/Archiv",
        fileName: "Rahmenvertrag 2026 final.pdf",
        found: true,
      },
    });
    // A file of the device goes into the app folder in OneDrive, and the document gets its link.
    await card
      .getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" })
      .click();
    await dialog.getByLabel("Datei zum Hochladen in OneDrive").setInputFiles({
      name: "Brief.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7 Brief"),
    });
    const upload = page.getByRole("dialog", { name: "In OneDrive hochladen" });
    await expect(upload.getByText("Brief.pdf", { exact: true })).toBeVisible();
    // The login of the upload came with the first click: no second window.
    await upload.getByRole("button", { name: "Hochladen" }).click();
    await expect(upload).toBeHidden();
    await expect(dialog.getByRole("group", { name: "Datei in OneDrive: Brief 1" })).toContainText(
      "Brief 1.pdf in /Apps/Pocket Apps/selbstaendig/Dokumente",
    );
    expect(uploads).toEqual([
      {
        url: "https://graph.microsoft.com/v1.0/me/drive/special/approot:/selbstaendig/Dokumente/Brief.pdf:/content?@microsoft.graph.conflictBehavior=rename",
        type: "application/pdf",
        size: 14,
      },
    ]);
    await dialog.getByRole("button", { name: "Speichern" }).click();
    await expect(card.getByRole("link", { name: "Brief 1" })).toBeVisible();
    const uploaded = await savedFile(page);
    expect(uploaded.data.clients[0]?.documents[1]).toMatchObject({
      title: "Brief 1",
      cloudFile: {
        service: "onedrive",
        folder: "/Apps/Pocket Apps/selbstaendig/Dokumente",
        fileName: "Brief 1.pdf",
      },
    });

    // The login for the files is not a storage: the data folder stays on this computer.
    await expect(page.getByRole("button", { name: `${FOLDER_NAME} / ${FILE}` })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test("shows long values in a narrow window and edits a fact with taps", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(
      page,
      businessFile([
        {
          id: "g1",
          title: "Auftritt im Netz mit einem sehr langen Namen der Gruppe",
          validFrom: null,
          earlier: [],
          facts: [
            fact("w1", "Website", "https://example.com/" + "x".repeat(80), {
              note: "y".repeat(90),
              documents: [
                { id: "d1", title: "t".repeat(90), link: "https://example.com/", note: "" },
              ],
              earlier: [
                {
                  id: "e1",
                  value: "z".repeat(90),
                  validFrom: "2024-01-01",
                  note: "n".repeat(90),
                  documents: [
                    {
                      id: "d0",
                      title: "u".repeat(90),
                      link: "https://example.com/" + "a".repeat(80),
                      note: "v".repeat(90),
                    },
                  ],
                },
              ],
            }),
            fact("i1", "IBAN", "DE02120300000000202051"),
          ],
        },
      ]),
    );

    expect(await overflow(page)).toBeLessThanOrEqual(0);
    for (const tab of ["Stammdaten", "Kunden", "Projekte", "Bewerbungen", "Plattformen"]) {
      await expect(page.getByRole("tab", { name: tab })).toBeInViewport({ ratio: 1 });
    }
    await page.getByRole("button", { name: /^Auftritt im Netz/ }).tap();
    await page.getByRole("button", { name: "Website: 1 Link" }).tap();
    await page.getByRole("button", { name: "Website: 1 früherer Wert" }).tap();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    // A tap on the value opens the dialog: the whole row is the button of the pencil. The tap needs
    // `force`: the button covers the value. Thus the test waits until the value stands still: the
    // rows above opened. A tap before hit the row above it (seen in the CI, 2026-12-09).
    const iban = page.getByText("DE02 1203 0000 0000 2020 51");
    await expect
      .poll(async () => {
        const before = (await iban.boundingBox())?.y;
        await page.waitForTimeout(150);
        return before !== undefined && before === (await iban.boundingBox())?.y;
      })
      .toBe(true);
    await iban.tap({ force: true });
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Wert")).toHaveValue("DE02120300000000202051");
    await dialog.getByLabel("Notiz (optional)").fill("Geschäftskonto");
    await dialog.getByRole("button", { name: "Speichern" }).tap();

    await expect(page.getByText("Geschäftskonto", { exact: true })).toBeVisible();
    // The status shows "Gespeichert" from the save before too: read the file again until the new save is in it.
    await expect
      .poll(async () => savedFact(await savedFile(page), "IBAN")?.note)
      .toBe("Geschäftskonto");
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});

test.describe("selbstaendig: a document from Dropbox", () => {
  test("uploads a file after one login, and the link and the check follow the file", async ({
    page,
    context,
    pageErrors,
  }) => {
    // The tests have no internet. These fakes stand for the Dropbox login and the Dropbox API.
    const cors = { "access-control-allow-origin": "*" };
    const folder = "/Apps/Pocket Apps/selbstaendig/Dokumente";
    const clientIds: (string | null)[] = [];
    const uploads: unknown[] = [];
    let path = `${folder}/Prüfung.pdf`;
    const metadata = () => ({
      ".tag": "file",
      id: "id:e2e",
      name: path.slice(path.lastIndexOf("/") + 1),
      path_display: path,
    });
    await context.route("https://www.dropbox.com/oauth2/authorize?**", (route) => {
      const url = new URL(route.request().url());
      clientIds.push(url.searchParams.get("client_id"));
      const back = new URL(url.searchParams.get("redirect_uri") ?? "");
      back.searchParams.set("code", "e2e-code");
      back.searchParams.set("state", url.searchParams.get("state") ?? "");
      return route.fulfill({ status: 302, headers: { location: back.href } });
    });
    await context.route("https://api.dropboxapi.com/oauth2/token", (route) =>
      route.fulfill({
        headers: cors,
        json: { access_token: "e2e-access", refresh_token: "e2e-refresh", expires_in: 14400 },
      }),
    );
    await context.route("https://content.dropboxapi.com/2/files/upload", (route) => {
      uploads.push(JSON.parse(route.request().headers()["dropbox-api-arg"] ?? ""));
      return route.fulfill({ headers: cors, json: metadata() });
    });
    await context.route("https://api.dropboxapi.com/2/files/get_metadata", (route) =>
      route.fulfill({ headers: cors, json: metadata() }),
    );
    const client: Client = {
      id: "c1",
      title: "Muster GmbH",
      validFrom: null,
      earlier: [],
      facts: [],
      contacts: [],
      documents: [],
    };
    await openWithFolder(page, businessFile([], [client]));
    await page.getByRole("tab", { name: "Kunden" }).click();
    await openGroup(page, "Muster GmbH");
    await page
      .getByRole("button", { name: "Dokument oder Link zu Muster GmbH hinzufügen" })
      .click();
    const dialog = page.getByRole("dialog", { name: "Dokument oder Link hinzufügen" });

    await dialog.getByLabel("Datei zum Hochladen in Dropbox").setInputFiles({
      name: "Prüfung.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7 Prüfung"),
    });
    const upload = page.getByRole("dialog", { name: "In Dropbox hochladen" });
    const loginWindow = page.waitForEvent("popup");
    await upload.getByRole("button", { name: "Bei Dropbox anmelden" }).click();
    const popup = await loginWindow;
    if (!popup.isClosed()) await popup.waitForEvent("close");
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await upload.getByRole("button", { name: "Hochladen" }).click();
    await expect(upload).toBeHidden();
    // The Dropbox app with access to all files, not the app of the storage.
    expect(clientIds).toEqual(["3yplch9dxuemq55"]);
    expect(uploads).toEqual([{ path, mode: "add", autorename: true }]);
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const card = page.getByRole("group", { name: "Muster GmbH", exact: true });
    const link = card.getByRole("link", { name: "Prüfung" });
    await expect(link).toHaveAttribute(
      "href",
      /\/selbstaendig\/Dokumente\?preview=Pr%C3%BCfung\.pdf$/,
    );

    // The user moves the file: the link has the new address before the click.
    path = "/Steuer/Prüfung 2026.pdf";
    await link.hover();
    const newLink = "https://www.dropbox.com/home/Steuer?preview=Pr%C3%BCfung%202026.pdf";
    await expect(link).toHaveAttribute("href", newLink);
    await card.getByRole("button", { name: "Dokumente von Muster GmbH prüfen" }).click();
    const check = page.getByRole("dialog", { name: "Dokumente prüfen" });
    await expect(check.getByRole("list", { name: "Verschoben oder umbenannt" })).toContainText(
      "Die Datei heißt jetzt Prüfung 2026.pdf. Sie liegt jetzt in /Steuer.",
    );
    await check.getByRole("button", { name: "Schließen" }).click();
    await expect
      .poll(async () => (await savedFile(page)).data.clients[0]?.documents)
      .toMatchObject([
        {
          title: "Prüfung",
          link: newLink,
          cloudFile: { service: "dropbox", fileId: "id:e2e", folder: "/Steuer", found: true },
        },
      ]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});
