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

type Earlier = { id: string; value: string; validFrom: string | null };
type Fact = {
  id: string;
  label: string;
  value: string;
  validFrom: string | null;
  link: string;
  note: string;
  earlier: Earlier[];
};
type Group = { id: string; title: string; facts: Fact[] };
type Contact = {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  note: string;
  reference: boolean;
};
type DocumentLink = { id: string; title: string; link: string; note: string };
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
type SavedFile = {
  app: string;
  schemaVersion: number;
  savedWith: string;
  data: { groups: Group[]; clients: Client[]; platforms: Client[]; projects: Project[] };
};

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, link: "", note: "", earlier: [], ...more };
}

const businessFile = (
  groups: Group[],
  clients: Client[] = [],
  platforms: Client[] = [],
  projects: Project[] = [],
) => dataFileText("selbstaendig", 1, { groups, clients, platforms, projects });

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

/** Shows the buttons that change the open group `title`. */
async function editGroup(page: Page, title: string) {
  await page.getByRole("button", { name: `Gruppe ${title} bearbeiten` }).click();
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
    await expect(page.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeHidden();
    await editGroup(page, "Steuer");
    await page.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }).click();
    const dialog = page.getByRole("dialog", { name: "Angabe bearbeiten" });
    await dialog.getByLabel("Wert", { exact: true }).fill("DE123456789");
    await dialog.getByLabel("Gilt seit (optional)").fill("2024-01-23");
    await dialog.getByLabel("Link (optional)").fill("https://www.bzst.de/");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const tax = page.getByRole("group", { name: "Steuer", exact: true });
    await expect(tax.getByText("DE123456789")).toBeVisible();
    await expect(tax.getByText("seit 23.01.2024")).toBeVisible();
    await expect(page.getByText("1 von 18 Angaben eingetragen")).toBeVisible();
    const saved = await savedFile(page);
    expect(saved).toMatchObject({ app: "selbstaendig", schemaVersion: 1, savedWith: version });
    expect(savedFact(saved, "Umsatzsteuer-ID")).toMatchObject({
      value: "DE123456789",
      validFrom: "2024-01-23",
      link: "https://www.bzst.de/",
    });

    await page.reload();

    // The closed group shows its first value and how many facts have no value.
    await expect(tax.getByText("DE123456789")).toBeVisible();
    await expect(tax.getByText("1 offen")).toBeVisible();
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID kopieren" })).toBeHidden();
    await openGroup(page, "Steuer");
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID kopieren" })).toBeVisible();
    await expect(tax.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeHidden();
    await expect(tax.getByRole("link", { name: "Umsatzsteuer-ID: Link öffnen" })).toHaveAttribute(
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
          facts: [fact("a1", "Wohnadresse", "Alte Gasse 2\n54321 Altstadt")],
        },
      ]),
    );

    await openGroup(page, "Adresse");
    await editGroup(page, "Adresse");
    await page.getByRole("button", { name: "Wohnadresse bearbeiten" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Wert", { exact: true }).fill("Neue Straße 7\n12345 Musterstadt");
    await dialog.getByLabel("Alten Wert im Verlauf behalten").check();
    await dialog.getByLabel("Gilt seit (optional)").fill("2026-09-01");
    await dialog.getByRole("button", { name: "Speichern" }).click();

    const card = page.getByRole("group", { name: "Adresse" });
    await expect(card.getByText("Neue Straße 7")).toBeVisible();
    await expect(card.getByText("seit 01.09.2026")).toBeVisible();
    const history = card.getByRole("button", { name: "Verlauf (1)" });
    await expect(history).toHaveCSS("cursor", "pointer");
    await history.click();
    const earlier = card.getByRole("list", { name: "Frühere Werte: Wohnadresse" });
    await expect(earlier).toContainText("bis 01.09.2026");
    await expect(earlier).toContainText("Alte Gasse 2");
    // The open group grew by the new lines and the history. It must not cut them off.
    const cut = await card
      .getByRole("region")
      .evaluate((region) => region.scrollHeight - region.clientHeight);
    expect(cut).toBeLessThanOrEqual(0);
    const saved = await savedFile(page);
    expect(savedFact(saved, "Wohnadresse")).toMatchObject({
      value: "Neue Straße 7\n12345 Musterstadt",
      validFrom: "2026-09-01",
      earlier: [{ value: "Alte Gasse 2\n54321 Altstadt", validFrom: null }],
    });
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
});

test.describe("selbstaendig: the clients", () => {
  test("adds a client in the tab Kunden and shows it again after a reload", async ({
    page,
    pageErrors,
  }) => {
    await openWithFolder(
      page,
      businessFile(
        [{ id: "g1", title: "Steuer", facts: [fact("t1", "Steuernummer", "257/123/45678")] }],
        [
          {
            id: "c1",
            title: "Muster GmbH",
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
    await expect(first.getByText("Köln")).toBeVisible();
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
    await expect(second.getByText("seit 01.01.2025")).toBeVisible();
    await openGroup(page, "Beispiel AG");
    await expect(second.getByRole("button", { name: "Zeitraum kopieren" })).toBeVisible();
    const people = second.getByRole("list", { name: "Kontakte" });
    await expect(people.getByText("Referenz")).toBeVisible();
    await expect(people.getByRole("link", { name: "anna@example.com" })).toHaveAttribute(
      "href",
      "mailto:anna@example.com",
    );
    await expect(second.getByRole("button", { name: "Zeitraum bearbeiten" })).toBeHidden();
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
    await expect(agency.getByText("5 % der Umsätze")).toBeVisible();
    await openGroup(page, "Muster Vermittlung");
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

    await page.getByRole("button", { name: "Dokument zu Videoplattform hinzufügen" }).click();
    const document = page.getByRole("dialog", { name: "Neues Dokument" });
    await document.getByLabel("Name").fill("Projektvertrag");
    await document.getByLabel("Link").fill("https://1drv.ms/b/c/abc");
    await document.getByRole("button", { name: "Speichern" }).click();
    const contract = added.getByRole("link", { name: "Projektvertrag" });
    await expect(contract).toHaveAttribute("href", "https://1drv.ms/b/c/abc");
    await expect(contract).toHaveAttribute("target", "_blank");
    await expect(added.getByText("OneDrive", { exact: true })).toBeVisible();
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
          facts: [
            fact("w1", "Website", "https://example.com/" + "x".repeat(80), {
              link: "https://example.com/",
              note: "y".repeat(90),
              earlier: [{ id: "e1", value: "z".repeat(90), validFrom: "2024-01-01" }],
            }),
            fact("i1", "IBAN", "DE02120300000000202051"),
          ],
        },
      ]),
    );

    expect(await overflow(page)).toBeLessThanOrEqual(0);
    for (const tab of ["Stammdaten", "Kunden", "Projekte", "Plattformen"]) {
      await expect(page.getByRole("tab", { name: tab })).toBeInViewport({ ratio: 1 });
    }
    await page.getByRole("button", { name: /^Auftritt im Netz/ }).tap();
    await page.getByRole("button", { name: "Verlauf (1)" }).tap();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: /^Gruppe Auftritt im Netz .* bearbeiten$/ }).tap();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "IBAN bearbeiten" }).tap();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Notiz (optional)").fill("Geschäftskonto");
    await dialog.getByRole("button", { name: "Speichern" }).tap();

    await expect(page.getByText("Geschäftskonto", { exact: true })).toBeVisible();
    const saved = await savedFile(page);
    expect(savedFact(saved, "IBAN")).toMatchObject({ note: "Geschäftskonto" });
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(pageErrors).toEqual([]);
  });
});
