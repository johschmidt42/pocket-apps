import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ListName } from "./facts.ts";
import { FactListView } from "./fact-list-view.tsx";
import { DataFileProvider, type Business, type Fact } from "./schema.ts";
import { formatDay, todayIso } from "./values.ts";

const FILE = "selbstaendig/selbstaendig.json";

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const DATA: Business = {
  clients: [],
  platforms: [],
  projects: [],
  applications: [],
  groups: [
    {
      id: "tax",
      title: "Steuer",
      validFrom: null,
      earlier: [],
      facts: [
        fact("vat", "Umsatzsteuer-ID", "DE123456789", {
          validFrom: "2024-01-23",
          note: "vom Bundeszentralamt",
          documents: [
            {
              id: "d-vat",
              title: "Bescheid BZSt",
              link: "https://www.bzst.de/",
              note: "Seite 1",
              cloudFile: null,
            },
          ],
        }),
        fact("number", "Steuernummer", "257/123/45678", {
          validFrom: "2024-02-01",
          earlier: [
            {
              id: "old-2",
              value: "222/222/22222",
              validFrom: "2023-01-01",
              note: "Bescheid vom alten Finanzamt",
              documents: [
                {
                  id: "d-old",
                  title: "Alter Bescheid",
                  link: "https://1drv.ms/b/alter-bescheid",
                  note: "",
                  cloudFile: null,
                },
              ],
            },
            { id: "old-1", value: "111/111/11111", validFrom: null, note: "", documents: [] },
          ],
        }),
      ],
    },
    {
      id: "bank",
      title: "Geschäftskonto",
      validFrom: null,
      earlier: [],
      facts: [fact("iban", "IBAN", "de02120300000000202051"), fact("bic", "BIC", "")],
    },
    {
      id: "web",
      title: "Auftritt im Netz",
      validFrom: null,
      earlier: [],
      facts: [
        fact("site", "Website", "https://example.dev/"),
        fact("mail", "E-Mail", "ich@example.dev"),
        fact("address", "Adresse", "Neue Straße 7\n12345 Musterstadt"),
      ],
    },
  ],
};

function fileText(data: Business): string {
  return JSON.stringify({
    app: "selbstaendig",
    schemaVersion: 4,
    savedWith: "4.0",
    savedAt: "2026-12-07T12:00:00.000Z",
    data,
  });
}

const HEADINGS = { groups: "Stammdaten", clients: "Kunden", platforms: "Plattformen" };

/**
 * Opens the app, then each group. Without `data`, the folder has no file: the app shows the preset
 * groups. `closed` leaves the groups as the app shows them first.
 */
async function open(data?: Business, closed?: "closed", list: ListName = "groups") {
  const folder = createMemoryFolder();
  if (data) folder.files.set(FILE, { text: fileText(data), lastModified: 1 });
  const user = userEvent.setup();
  render(
    <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
      <FactListView list={list} />
    </DataFileProvider>,
  );
  await screen.findByRole("heading", { level: 2, name: HEADINGS[list] });
  if (closed === undefined) {
    for (const heading of screen.queryAllByRole("heading", { level: 3 })) {
      await user.click(within(heading).getByRole("button"));
    }
  }
  return { user, folder };
}

function group(title: string) {
  return within(screen.getByRole("group", { name: title }));
}

/** The titles of the groups in the order of the screen. */
function groupTitles(): string[] {
  return screen
    .queryAllByRole("group")
    .map((item) => document.getElementById(item.getAttribute("aria-labelledby")!)!.textContent);
}

function savedData(folder: ReturnType<typeof createMemoryFolder>): Business | null {
  const text = folder.files.get(FILE)?.text;
  return text === undefined ? null : (JSON.parse(text) as { data: Business }).data;
}

function savedFact(folder: ReturnType<typeof createMemoryFolder>, label: string): Fact | undefined {
  return savedData(folder)
    ?.groups.flatMap((item) => item.facts)
    .find((item) => item.label === label);
}

async function save(user: UserEvent) {
  await user.click(screen.getByRole("button", { name: "Speichern" }));
}

/** Opens the menu of a group and clicks on one of its items. */
async function pickInMenu(user: UserEvent, title: string, item: string) {
  await user.click(screen.getByRole("button", { name: `Mehr zu ${title}` }));
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

describe("FactListView", () => {
  it("shows each group closed first, and opens and closes a group with a click", async () => {
    const { user } = await open(DATA, "closed");

    expect(groupTitles()).toEqual(["Steuer", "Geschäftskonto", "Auftritt im Netz"]);
    expect(
      screen.getByRole("button", { name: "Steuer 2 von 2 Angaben eingetragen" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByRole("button", { name: "Geschäftskonto 1 von 2 Angaben eingetragen" }),
    ).toBeInTheDocument();
    // A closed group shows how many facts it has, but no value: a value can be private.
    expect(group("Steuer").getByText("2 Angaben")).toBeInTheDocument();
    expect(group("Steuer").queryByText(/DE123456789/)).toBeNull();
    expect(group("Geschäftskonto").getByText("1 offen")).toBeInTheDocument();
    expect(group("Steuer").queryByText(/offen$/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    expect(group("Steuer").getByText("DE123456789")).toBeInTheDocument();
    expect(group("Steuer").getByText("2 Angaben")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "IBAN bearbeiten" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Geschäftskonto \d/ }));
    expect(group("Geschäftskonto").getByText("DE02 1203 0000 0000 2020 51")).toBeInTheDocument();
    expect(group("Steuer").getByText("DE123456789")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    await waitFor(() => {
      expect(screen.queryByText("DE123456789")).toBeNull();
    });
  });

  it("shows the buttons that change an open group at once, and the rare actions in its menu", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));

    expect(
      group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID kopieren" }),
    ).toBeInTheDocument();
    expect(
      group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /löschen/i })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Mehr zu Steuer" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Umbenennen",
      "Wechsel eintragen",
      "Früheren Stand nachtragen",
      "Löschen",
    ]);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens a new group, so that the user can add its first fact", async () => {
    const { user } = await open(DATA, "closed");

    await user.click(screen.getByRole("button", { name: "Gruppe hinzufügen" }));
    await user.type(screen.getByLabelText("Name der Gruppe"), "Versicherungen");
    await save(user);

    expect(
      group("Versicherungen").getByRole("button", { name: "Angabe zu Versicherungen hinzufügen" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("DE123456789")).toBeNull();
  });

  it("starts a new file with the preset groups and empty facts", async () => {
    await open();

    expect(groupTitles()).toEqual([
      "Steuer",
      "Finanzamt",
      "Geschäftskonto",
      "Kreditkarte",
      "Steuerberater",
      "Adresse",
      "Auftritt im Netz",
    ]);
    expect(screen.getByText("0 von 18 Angaben eingetragen")).toBeInTheDocument();
    expect(group("Steuer").getAllByText("Noch nicht eingetragen")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /kopieren$/ })).toBeNull();
  });

  it("fills in a value and saves it in the data file", async () => {
    const { user, folder } = await open();

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Angabe bearbeiten" }));
    expect(dialog.getByLabelText("Bezeichnung")).toHaveValue("Umsatzsteuer-ID");
    await user.type(dialog.getByLabelText("Wert"), " DE123456789 ");
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2024-01-23");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Steuer").getByText("DE123456789")).toBeInTheDocument();
    expect(group("Steuer").getByText("seit 23.01.2024")).toBeInTheDocument();
    expect(screen.getByText("1 von 18 Angaben eingetragen")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedFact(folder, "Umsatzsteuer-ID")).toMatchObject({
        value: "DE123456789",
        validFrom: "2024-01-23",
        earlier: [],
      });
    });
  });

  it("shows the first day and the note of a fact, and its documents after a click", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));

    expect(group("Steuer").getByText("seit 23.01.2024")).toBeInTheDocument();
    expect(group("Steuer").getByText("vom Bundeszentralamt")).toBeInTheDocument();
    expect(screen.getByText("6 von 7 Angaben eingetragen")).toBeInTheDocument();
    // The documents are details of the fact: a button says how many there are.
    expect(group("Steuer").queryByRole("link", { name: "Bescheid BZSt" })).toBeNull();
    const details = group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID: 1 Link" });
    expect(details).toHaveAttribute("aria-expanded", "false");

    await user.click(details);

    expect(details).toHaveAttribute("aria-expanded", "true");
    const documents = within(
      group("Steuer").getByRole("list", { name: "Dokumente: Umsatzsteuer-ID" }),
    );
    const link = documents.getByRole("link", { name: "Bescheid BZSt" });
    expect(link).toHaveAttribute("href", "https://www.bzst.de/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(documents.getByText("bzst.de · Seite 1")).toBeInTheDocument();
    expect(documents.getByRole("button", { name: "Link Bescheid BZSt bearbeiten" })).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Dokument oder Link zu Umsatzsteuer-ID hinzufügen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.type(dialog.getByLabelText("Name"), "Bestätigung");
    await user.type(dialog.getByLabelText("Link"), "https://www.bzst.de/bestaetigung");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(documents.getByRole("link", { name: "Bestätigung" })).toBeInTheDocument();
    expect(details).toHaveAccessibleName("Umsatzsteuer-ID: 2 Links");

    await user.click(details);
    expect(group("Steuer").queryByRole("link", { name: "Bescheid BZSt" })).toBeNull();
  });

  it("shows an IBAN in groups of four and copies it without spaces", async () => {
    const { user } = await open(DATA);

    expect(group("Geschäftskonto").getByText("DE02 1203 0000 0000 2020 51")).toBeInTheDocument();
    await user.click(group("Geschäftskonto").getByRole("button", { name: "IBAN kopieren" }));

    expect(await screen.findByRole("button", { name: "IBAN kopiert" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("DE02120300000000202051");
    expect(group("Geschäftskonto").queryByRole("button", { name: "BIC kopieren" })).toBeNull();
  });

  it("shows a web address and an e-mail address as links, and an address in lines", async () => {
    await open(DATA);

    expect(group("Auftritt im Netz").getByRole("link", { name: "example.dev" })).toHaveAttribute(
      "href",
      "https://example.dev/",
    );
    expect(
      group("Auftritt im Netz").getByRole("link", { name: "ich@example.dev" }),
    ).toHaveAttribute("href", "mailto:ich@example.dev");
    expect(
      group("Auftritt im Netz").getByText(/Neue Straße 7\s+12345 Musterstadt/),
    ).toBeInTheDocument();
  });

  it("shows since when a value applies and its note in one line", async () => {
    await open(DATA);

    const lines = group("Steuer")
      .getAllByRole("paragraph")
      .map((line) => line.textContent);
    expect(lines).toContain("seit 23.01.2024 · vom Bundeszentralamt");
    // A day without a note has no dot.
    expect(lines).toContain("seit 01.02.2024");
    expect(group("Geschäftskonto").queryByText(/^seit /)).toBeNull();
  });

  it("names the documents and the earlier values on the button that shows them", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    await user.click(screen.getByRole("button", { name: /^Geschäftskonto \d/ }));

    expect(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    ).toHaveTextContent("2 frühere Werte");
    expect(
      group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID: 1 Link" }),
    ).toHaveTextContent("1 Link");
    // A fact without documents and earlier values has no details.
    expect(group("Geschäftskonto").queryByRole("button", { name: /^IBAN: / })).toBeNull();
  });

  it("opens the documents and the earlier values of a fact each on its own", async () => {
    const data = structuredClone(DATA);
    const number = data.groups[0]?.facts.find((fact) => fact.label === "Steuernummer");
    number?.documents.push({
      id: "d-number",
      title: "Neuer Bescheid",
      link: "https://1drv.ms/b/neu",
      note: "",
      cloudFile: null,
    });
    const { user } = await open(data, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    const documents = group("Steuer").getByRole("button", { name: "Steuernummer: 1 Dokument" });
    const earlier = group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" });

    await user.click(documents);
    expect(group("Steuer").getByRole("link", { name: "Neuer Bescheid" })).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeNull();
    expect(earlier).toHaveAttribute("aria-expanded", "false");

    await user.click(earlier);
    expect(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeInTheDocument();
    await user.click(documents);
    expect(group("Steuer").queryByRole("link", { name: "Neuer Bescheid" })).toBeNull();
    expect(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeInTheDocument();
  });

  it("shows the earlier values with their time, note and documents in the details", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    const toggle = group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    const list = within(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" }));
    expect(list.getByText("01.01.2023 bis 01.02.2024")).toBeInTheDocument();
    expect(list.getByText("222/222/22222")).toBeInTheDocument();
    // An earlier value shows its own note and its own documents.
    expect(list.getByText("Bescheid vom alten Finanzamt")).toBeInTheDocument();
    expect(
      within(list.getByRole("list", { name: "Dokumente: Früherer Wert 222/222/22222" })).getByRole(
        "link",
        { name: "Alter Bescheid" },
      ),
    ).toHaveAttribute("href", "https://1drv.ms/b/alter-bescheid");
    expect(list.getByText("bis 01.01.2023")).toBeInTheDocument();
    expect(list.getByText("111/111/11111")).toBeInTheDocument();
    expect(list.queryByRole("list", { name: "Dokumente: Früherer Wert 111/111/11111" })).toBeNull();
    expect(list.getAllByRole("button", { name: /^Früheren Wert .+ bearbeiten$/ })).toHaveLength(2);
    await user.click(
      list.getByRole("button", {
        name: "Dokument oder Link zu Früherer Wert 111/111/11111 hinzufügen",
      }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.type(dialog.getByLabelText("Name"), "Erster Bescheid");
    await user.type(dialog.getByLabelText("Link"), "https://1drv.ms/b/erster-bescheid");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));
    expect(
      within(list.getByRole("list", { name: "Dokumente: Früherer Wert 111/111/11111" })).getByRole(
        "link",
        { name: "Erster Bescheid" },
      ),
    ).toBeInTheDocument();
    expect(toggle).toHaveAccessibleName("Steuernummer: 2 frühere Werte");

    await user.click(toggle);
    expect(screen.queryByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeNull();
  });

  it("keeps the old value in the history after a real change", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "IBAN bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByLabelText("Alten Wert als früheren Wert behalten")).toBeNull();
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE89370400440532013000");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    // A change starts today, if the fact had no other day.
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue(todayIso());
    await save(user);

    expect(group("Geschäftskonto").getByText("DE89 3704 0044 0532 0130 00")).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText(`seit ${formatDay(todayIso())}`)).toBeInTheDocument();
    await user.click(
      group("Geschäftskonto").getByRole("button", { name: "IBAN: 1 früherer Wert" }),
    );
    expect(group("Geschäftskonto").getByText(`bis ${formatDay(todayIso())}`)).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText("DE02 1203 0000 0000 2020 51")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedFact(folder, "IBAN")?.earlier).toMatchObject([
        { value: "de02120300000000202051", validFrom: null },
      ]);
    });
  });

  it("keeps a first day that the user gave for the change", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Steuernummer bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "257/555/00000");
    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2026-09-01");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue("2026-09-01");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")).toMatchObject({
        value: "257/555/00000",
        validFrom: "2026-09-01",
        earlier: [
          { value: "257/123/45678", validFrom: "2024-02-01" },
          { id: "old-2" },
          { id: "old-1" },
        ],
      });
    });
  });

  it("gives the first day back when the user does not keep the old value after all", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Steuernummer bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Wert"), "9");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue(todayIso());
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue("2024-02-01");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")).toMatchObject({
        value: "257/123/456789",
        validFrom: "2024-02-01",
      });
    });
    expect(savedFact(folder, "Steuernummer")?.earlier).toHaveLength(2);
  });

  it("refuses a change that starts before the old value", async () => {
    const { user } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Steuernummer bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Wert"), "9");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2023-12-31");
    await save(user);

    expect(
      dialog.getByText(
        "Der Wert davor gilt seit 01.02.2024. Wähle diesen Tag oder einen späteren.",
      ),
    ).toBeInTheDocument();
    expect(dialog.getByLabelText("Gilt seit (optional)")).toBeInvalid();

    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2024-02-01");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      group("Steuer").getByRole("button", { name: "Steuernummer: 3 frühere Werte" }),
    ).toBeInTheDocument();
  });

  it("refuses a first day before an earlier value, also for a correction", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Steuernummer bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2022-12-31");
    await save(user);

    expect(
      dialog.getByText(
        "Der Wert davor gilt seit 01.01.2023. Wähle diesen Tag oder einen späteren.",
      ),
    ).toBeInTheDocument();

    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.type(dialog.getByLabelText("Gilt seit (optional)"), "2023-01-01");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.validFrom).toBe("2023-01-01");
    });
  });

  it("refuses a first day of an earlier value before the value that was before it", async () => {
    const { user } = await open(DATA);
    await user.click(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 111/111/11111 bearbeiten" }),
    );
    await user.type(screen.getByLabelText("Galt seit (optional)"), "2020-05-01");
    await save(user);

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Galt seit (optional)"));
    await user.type(dialog.getByLabelText("Galt seit (optional)"), "2020-04-30");
    await save(user);

    expect(
      dialog.getByText(
        "Der Wert davor gilt seit 01.05.2020. Wähle diesen Tag oder einen späteren.",
      ),
    ).toBeInTheDocument();
  });

  it("corrects a value without a history, and removes the first day", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE999999999");
    await user.clear(dialog.getByLabelText("Gilt seit (optional)"));
    await user.clear(dialog.getByLabelText("Notiz (optional)"));
    await save(user);

    expect(group("Steuer").getByText("DE999999999")).toBeInTheDocument();
    expect(group("Steuer").queryByText(/^seit 23/)).toBeNull();
    await waitFor(() => {
      expect(savedFact(folder, "Umsatzsteuer-ID")).toMatchObject({
        value: "DE999999999",
        validFrom: null,
        note: "",
        earlier: [],
      });
    });
  });

  it("moves the note and the documents of the old value to the earlier value", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE999999999");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    // The note belongs to the old value. The new value starts without it.
    expect(dialog.getByLabelText("Notiz (optional)")).toHaveValue("");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    expect(dialog.getByLabelText("Notiz (optional)")).toHaveValue("vom Bundeszentralamt");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    await user.type(dialog.getByLabelText("Notiz (optional)"), "neuer Bescheid");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Umsatzsteuer-ID")).toMatchObject({
        value: "DE999999999",
        note: "neuer Bescheid",
        documents: [],
        earlier: [
          {
            value: "DE123456789",
            validFrom: "2024-01-23",
            note: "vom Bundeszentralamt",
            documents: [{ id: "d-vat", title: "Bescheid BZSt" }],
          },
        ],
      });
    });
    expect(
      group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID: 1 früherer Wert" }),
    ).toBeInTheDocument();
  });

  it("adds a document to an earlier value", async () => {
    const { user, folder } = await open(DATA);
    await user.click(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    );

    await user.click(
      screen.getByRole("button", {
        name: "Dokument oder Link zu Früherer Wert 111/111/11111 hinzufügen",
      }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Dokument oder Link hinzufügen" }));
    await user.type(dialog.getByLabelText("Name"), "Erster Bescheid");
    await user.type(dialog.getByLabelText("Link"), "https://1drv.ms/b/erster-bescheid");
    await save(user);

    expect(
      within(
        screen.getByRole("list", { name: "Dokumente: Früherer Wert 111/111/11111" }),
      ).getByRole("link", { name: "Erster Bescheid" }),
    ).toHaveAttribute("href", "https://1drv.ms/b/erster-bescheid");
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier[1]?.documents).toMatchObject([
        { title: "Erster Bescheid", link: "https://1drv.ms/b/erster-bescheid" },
      ]);
    });
    // The documents of the value of today did not change.
    expect(savedFact(folder, "Steuernummer")?.documents).toEqual([]);
  });

  it("adds a note and a first day to an earlier value", async () => {
    const { user, folder } = await open(DATA);
    await user.click(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    );

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 111/111/11111 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Früheren Wert bearbeiten" }));
    expect(dialog.getByText(/Ein früherer Wert der Angabe „Steuernummer“/)).toBeInTheDocument();
    expect(dialog.getByLabelText("Wert")).toHaveValue("111/111/11111");
    expect(dialog.getByLabelText("Galt seit (optional)")).toHaveValue("");
    await user.type(dialog.getByLabelText("Galt seit (optional)"), "2020-05-01");
    await user.type(dialog.getByLabelText("Notiz (optional)"), " Erster Bescheid ");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    const list = within(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" }));
    expect(list.getByText("01.05.2020 bis 01.01.2023")).toBeInTheDocument();
    expect(list.getByText("Erster Bescheid")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier).toEqual([
        DATA.groups[0]?.facts[1]?.earlier[0],
        {
          id: "old-1",
          value: "111/111/11111",
          validFrom: "2020-05-01",
          note: "Erster Bescheid",
          documents: [],
        },
      ]);
    });
  });

  it("refuses an earlier value without a value or with a wrong day", async () => {
    const { user, folder } = await open(DATA);
    await user.click(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    );

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.clear(dialog.getByLabelText("Galt seit (optional)"));
    await user.type(dialog.getByLabelText("Galt seit (optional)"), "2024-03-01");
    expect(dialog.queryByText("Gib einen Wert ein.")).toBeNull();
    await save(user);

    expect(dialog.getByText("Gib einen Wert ein.")).toBeInTheDocument();
    expect(dialog.getByLabelText("Wert")).toBeInvalid();
    expect(
      dialog.getByText(
        "Der nächste Wert gilt seit 01.02.2024. Wähle diesen Tag oder einen früheren.",
      ),
    ).toBeInTheDocument();
    expect(dialog.getByLabelText("Galt seit (optional)")).toBeInvalid();

    await user.type(dialog.getByLabelText("Wert"), "222/222/00000");
    await user.clear(dialog.getByLabelText("Galt seit (optional)"));
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier[0]).toEqual({
        id: "old-2",
        value: "222/222/00000",
        validFrom: null,
        note: "Bescheid vom alten Finanzamt",
        // The change of the value keeps the documents.
        documents: DATA.groups[0]?.facts[1]?.earlier[0]?.documents,
      });
    });
  });

  it("removes an earlier value after the user confirms", async () => {
    const { user, folder } = await open(DATA);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    );

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    await user.click(screen.getByRole("button", { name: "Früheren Wert löschen" }));
    expect(confirm).toHaveBeenCalledWith(
      "Früheren Wert „222/222/22222“ löschen? Das löscht auch: 1 Dokument.",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Escape closes the dialog and changes nothing.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      group("Steuer").getByRole("button", { name: "Steuernummer: 2 frühere Werte" }),
    ).toBeInTheDocument();
    confirm.mockReturnValue(true);

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    await user.click(screen.getByRole("button", { name: "Früheren Wert löschen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      within(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(1);
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier.map((item) => item.id)).toEqual(["old-1"]);
    });
    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 111/111/11111 bearbeiten" }),
    );
    await user.click(screen.getByRole("button", { name: "Früheren Wert löschen" }));
    expect(screen.queryByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeNull();
    expect(group("Steuer").queryByRole("button", { name: /frühere Werte/ })).toBeNull();
  });

  it("adds a fact to a group, and a document to the fact", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Angabe zu Geschäftskonto hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neue Angabe" }));
    expect(
      dialog.getByText("Die Angabe kommt in die Gruppe „Geschäftskonto“."),
    ).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Angabe löschen" })).toBeNull();
    await user.type(dialog.getByLabelText("Bezeichnung"), "Bank");
    await user.type(dialog.getByLabelText("Wert"), "Musterbank");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "seit der Gründung");
    await save(user);

    expect(group("Geschäftskonto").getByText("Musterbank")).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText("seit der Gründung")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedData(folder)?.groups[1]?.facts.map((item) => item.label)).toEqual([
        "IBAN",
        "BIC",
        "Bank",
      ]);
    });

    // The dialog of the fact adds its first document. The fields show only on request.
    await user.click(screen.getByRole("button", { name: "Bank bearbeiten" }));
    const editing = within(screen.getByRole("dialog", { name: "Angabe bearbeiten" }));
    expect(editing.queryByLabelText("Link zum Dokument")).toBeNull();
    await user.click(editing.getByRole("button", { name: "Dokument oder Link" }));
    await user.type(editing.getByLabelText("Link zum Dokument"), "bank.example.com/vertrag");
    await save(user);
    expect(editing.getByText("Gib dem Dokument einen Namen.")).toBeInTheDocument();
    await user.type(editing.getByLabelText("Name des Dokuments"), "Kontovertrag");
    await save(user);

    await user.click(group("Geschäftskonto").getByRole("button", { name: "Bank: 1 Link" }));
    expect(group("Geschäftskonto").getByRole("link", { name: "Kontovertrag" })).toHaveAttribute(
      "href",
      "https://bank.example.com/vertrag",
    );
    await waitFor(() => {
      expect(savedFact(folder, "Bank")?.documents).toMatchObject([
        {
          title: "Kontovertrag",
          link: "https://bank.example.com/vertrag",
          note: "",
          cloudFile: null,
        },
      ]);
    });
  });

  it("adds a new fact together with its document", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Angabe zu Geschäftskonto hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neue Angabe" }));
    await user.type(dialog.getByLabelText("Bezeichnung"), "Bank");
    await user.click(dialog.getByRole("button", { name: "Dokument oder Link" }));
    await user.type(dialog.getByLabelText("Link zum Dokument"), "https://bank.example.com/vertrag");
    await user.type(dialog.getByLabelText("Name des Dokuments"), "Kontovertrag");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Bank")).toMatchObject({
        value: "",
        documents: [{ title: "Kontovertrag", link: "https://bank.example.com/vertrag" }],
      });
    });
  });

  it("gives a document from the dialog to the new value, not to the old one", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }));
    const dialog = within(screen.getByRole("dialog", { name: "Angabe bearbeiten" }));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE987654321");
    await user.click(dialog.getByLabelText("Alten Wert als früheren Wert behalten"));
    await user.click(dialog.getByRole("button", { name: "Dokument oder Link" }));
    await user.type(dialog.getByLabelText("Link zum Dokument"), "https://www.bzst.de/neu");
    await user.type(dialog.getByLabelText("Name des Dokuments"), "Neuer Bescheid");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Umsatzsteuer-ID")).toMatchObject({
        value: "DE987654321",
        documents: [{ title: "Neuer Bescheid" }],
        earlier: [{ value: "DE123456789", documents: [{ title: "Bescheid BZSt" }] }],
      });
    });
  });

  it("asks for a label before it saves", async () => {
    const { user } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Angabe zu Steuer hinzufügen" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByText("Gib eine Bezeichnung ein.")).toBeNull();
    await save(user);

    expect(dialog.getByText("Gib eine Bezeichnung ein.")).toBeInTheDocument();
    expect(dialog.getByLabelText("Bezeichnung")).toBeInvalid();

    await user.type(dialog.getByLabelText("Bezeichnung"), "Betriebsnummer");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Steuer").getByText("Betriebsnummer")).toBeInTheDocument();
  });

  it("removes a fact only after the user confirms", async () => {
    const { user, folder } = await open(DATA);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    await user.click(screen.getByRole("button", { name: "BIC bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Angabe löschen" }));

    expect(confirm).toHaveBeenCalledWith("Angabe „BIC“ löschen?");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Angabe löschen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Geschäftskonto").queryByText("BIC")).toBeNull();
    await waitFor(() => {
      expect(savedData(folder)?.groups[1]?.facts.map((item) => item.label)).toEqual(["IBAN"]);
    });
  });

  it("closes the dialog with Escape and changes nothing", async () => {
    const { user } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "BIC bearbeiten" }));
    await user.type(screen.getByLabelText("Wert"), "BYLADEM1001");
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Geschäftskonto").queryByText("BYLADEM1001")).toBeNull();
  });

  it("adds, renames and removes a group", async () => {
    const { user, folder } = await open(DATA);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);

    await user.click(screen.getByRole("button", { name: "Gruppe hinzufügen" }));
    await user.type(screen.getByLabelText("Name der Gruppe"), "Versicherungen");
    await save(user);

    expect(groupTitles()).toEqual([
      "Steuer",
      "Geschäftskonto",
      "Auftritt im Netz",
      "Versicherungen",
    ]);
    expect(
      group("Versicherungen").getByText("Noch keine Angaben. Füge die erste mit „Angabe“ hinzu."),
    ).toBeInTheDocument();

    await pickInMenu(user, "Geschäftskonto", "Umbenennen");
    await user.clear(screen.getByLabelText("Name der Gruppe"));
    await user.type(screen.getByLabelText("Name der Gruppe"), "Konto");
    await save(user);
    await pickInMenu(user, "Steuer", "Löschen");

    expect(confirm).toHaveBeenCalledWith("Gruppe „Steuer“ mit ihren 2 Angaben löschen?");
    expect(groupTitles()).toEqual(["Konto", "Auftritt im Netz", "Versicherungen"]);
    await waitFor(() => {
      expect(savedData(folder)?.groups.map((item) => item.title)).toEqual([
        "Konto",
        "Auftritt im Netz",
        "Versicherungen",
      ]);
    });
  });

  it("keeps a group when the user cancels, and closes the name dialog with Escape", async () => {
    const { user } = await open({
      clients: [],
      platforms: [],
      projects: [],
      applications: [],
      groups: [
        {
          id: "g",
          title: "Adresse",
          validFrom: null,
          earlier: [],
          facts: [fact("a", "Wohnadresse", "")],
        },
      ],
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    await pickInMenu(user, "Adresse", "Löschen");
    expect(confirm).toHaveBeenCalledWith("Gruppe „Adresse“ mit ihrer Angabe löschen?");
    expect(groupTitles()).toEqual(["Adresse"]);

    await user.click(screen.getByRole("button", { name: "Gruppe hinzufügen" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    confirm.mockReturnValue(true);
    await pickInMenu(user, "Adresse", "Löschen");
    expect(
      screen.getByText("Noch keine Gruppen. Füge die erste hinzu, zum Beispiel „Steuer“."),
    ).toBeInTheDocument();
  });
  it("shows the clients in their own list, with the first values of a closed client", async () => {
    await open(
      {
        groups: DATA.groups,
        platforms: [],
        projects: [],
        applications: [],
        clients: [
          {
            id: "c1",
            title: "Muster GmbH",
            validFrom: null,
            earlier: [],
            facts: [
              fact("c1-a", "Adresse", "Beispielplatz 1\n50679 Köln"),
              fact("c1-w", "Website", "https://example.com/"),
              fact("c1-p", "Ansprechpartner", ""),
            ],
            contacts: [],
            documents: [],
          },
          {
            id: "c2",
            title: "Beispiel AG",
            validFrom: null,
            earlier: [],
            facts: [fact("c2-a", "Ort", "")],
            contacts: [],
            documents: [],
          },
        ],
      },
      "closed",
      "clients",
    );

    expect(groupTitles()).toEqual(["Muster GmbH", "Beispiel AG"]);
    expect(screen.getByText("2 von 4 Angaben eingetragen")).toBeInTheDocument();
    expect(group("Muster GmbH").getByText("3 Angaben")).toBeInTheDocument();
    expect(group("Muster GmbH").queryByText(/Köln/)).toBeNull();
    expect(group("Muster GmbH").getByText("1 offen")).toBeInTheDocument();
    expect(group("Beispiel AG").getByText("1 Angabe")).toBeInTheDocument();
    expect(group("Beispiel AG").getByText("1 offen")).toBeInTheDocument();
  });

  it("adds a client with a fact, renames the client and removes it", async () => {
    const { user, folder } = await open(DATA, "closed", "clients");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);

    expect(screen.getByText("Noch keine Kunden. Füge den ersten hinzu.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Kunden hinzufügen" }));
    const naming = within(screen.getByRole("dialog", { name: "Neuer Kunde" }));
    await user.type(naming.getByLabelText("Name des Kunden"), "Muster GmbH");
    await save(user);

    await user.click(screen.getByRole("button", { name: "Angabe zu Muster GmbH hinzufügen" }));
    await user.type(screen.getByLabelText("Bezeichnung"), "Zeitraum");
    await user.type(screen.getByLabelText("Wert"), "seit 2024");
    await save(user);

    expect(group("Muster GmbH").getByText("seit 2024")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedData(folder)?.clients).toMatchObject([
        { title: "Muster GmbH", facts: [{ label: "Zeitraum", value: "seit 2024" }] },
      ]);
    });
    expect(savedData(folder)?.groups).toEqual(DATA.groups);

    await pickInMenu(user, "Muster GmbH", "Umbenennen");
    const renaming = within(screen.getByRole("dialog", { name: "Kunden umbenennen" }));
    await user.clear(renaming.getByLabelText("Name des Kunden"));
    await user.type(renaming.getByLabelText("Name des Kunden"), "Muster AG");
    await save(user);
    expect(groupTitles()).toEqual(["Muster AG"]);

    await pickInMenu(user, "Muster AG", "Löschen");
    expect(confirm).toHaveBeenCalledWith("Kunden „Muster AG“ mit seiner Angabe löschen?");
    expect(groupTitles()).toEqual([]);
    await waitFor(() => {
      expect(savedData(folder)?.clients).toEqual([]);
    });
  });
  it("adds a contact to a client, marks it as a reference, changes it and removes it", async () => {
    const { user, folder } = await open(
      {
        groups: [],
        platforms: [],
        projects: [],
        applications: [],
        clients: [
          {
            id: "c1",
            title: "Muster GmbH",
            validFrom: null,
            earlier: [],
            facts: [],
            contacts: [],
            documents: [],
          },
        ],
      },
      undefined,
      "clients",
    );
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const contacts = () => within(group("Muster GmbH").getByRole("list", { name: "Kontakte" }));

    expect(
      group("Muster GmbH").getByText(
        "Noch keine Kontakte, zum Beispiel ein Ansprechpartner oder eine Referenz.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Kontakt zu Muster GmbH hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neuer Kontakt" }));
    await save(user);
    expect(dialog.getByText("Gib einen Namen ein.")).toBeInTheDocument();
    await user.type(dialog.getByLabelText("Name"), " Anna Beispiel ");
    await user.type(dialog.getByLabelText("Rolle (optional)"), "Projektleiterin");
    await user.type(dialog.getByLabelText("E-Mail (optional)"), "anna");
    await save(user);
    expect(dialog.getByText(/^Gib eine E-Mail-Adresse ein/)).toBeInTheDocument();
    await user.type(dialog.getByLabelText("E-Mail (optional)"), "@example.com");
    await user.type(dialog.getByLabelText("Telefon (optional)"), "0221 456-0");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "bis 2024");
    await user.click(dialog.getByLabelText("Referenz"));
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(contacts().getByText("Anna Beispiel")).toBeInTheDocument();
    expect(contacts().getByText("Projektleiterin")).toBeInTheDocument();
    expect(contacts().getByText("Referenz")).toBeInTheDocument();
    expect(contacts().getByText("bis 2024")).toBeInTheDocument();
    expect(contacts().getByRole("link", { name: "anna@example.com" })).toHaveAttribute(
      "href",
      "mailto:anna@example.com",
    );
    expect(contacts().getByRole("link", { name: "0221 456-0" })).toHaveAttribute(
      "href",
      "tel:02214560",
    );
    await user.click(
      contacts().getByRole("button", { name: "Telefon von Anna Beispiel kopieren" }),
    );
    expect(await navigator.clipboard.readText()).toBe("0221 456-0");
    await waitFor(() => {
      expect(savedData(folder)?.clients[0]?.contacts).toMatchObject([
        {
          name: "Anna Beispiel",
          role: "Projektleiterin",
          email: "anna@example.com",
          phone: "0221 456-0",
          note: "bis 2024",
          reference: true,
        },
      ]);
    });

    await user.click(screen.getByRole("button", { name: "Kontakt Anna Beispiel bearbeiten" }));
    const editing = within(screen.getByRole("dialog", { name: "Kontakt bearbeiten" }));
    expect(editing.getByLabelText("Referenz")).toBeChecked();
    await user.click(editing.getByLabelText("Referenz"));
    await user.clear(editing.getByLabelText("E-Mail (optional)"));
    await user.clear(editing.getByLabelText("Telefon (optional)"));
    await user.clear(editing.getByLabelText("Rolle (optional)"));
    await user.clear(editing.getByLabelText("Notiz (optional)"));
    await save(user);

    expect(contacts().getByText("Anna Beispiel")).toBeInTheDocument();
    expect(contacts().queryByText("Referenz")).toBeNull();
    expect(contacts().queryByRole("link")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Kontakt Anna Beispiel bearbeiten" }));
    confirm.mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "Kontakt löschen" }));
    expect(confirm).toHaveBeenCalledWith("Kontakt „Anna Beispiel“ löschen?");
    expect(screen.getByRole("dialog", { name: "Kontakt bearbeiten" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Kontakt Anna Beispiel bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Kontakt löschen" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(savedData(folder)?.clients[0]?.contacts).toEqual([]);
    });
  });

  it("shows the contacts of a client with the buttons that change them", async () => {
    const { user } = await open(
      {
        groups: DATA.groups,
        platforms: [],
        projects: [],
        applications: [],
        clients: [
          {
            id: "c1",
            title: "Muster GmbH",
            validFrom: null,
            earlier: [],
            facts: [],
            contacts: [
              {
                id: "p1",
                name: "Ben Muster",
                role: "",
                email: "",
                phone: "",
                note: "",
                reference: true,
              },
            ],
            documents: [],
          },
        ],
      },
      "closed",
      "clients",
    );
    await user.click(screen.getByRole("button", { name: /^Muster GmbH \d/ }));

    expect(group("Muster GmbH").getByText("Ben Muster")).toBeInTheDocument();
    expect(group("Muster GmbH").getByText("Referenz")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Kontakt Ben Muster bearbeiten" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Kontakt zu Muster GmbH hinzufügen" })).toBeVisible();
  });

  it("shows no contacts in the master data", async () => {
    await open(DATA);

    expect(screen.queryByRole("heading", { name: "Kontakte" })).toBeNull();
  });
  it("adds a platform with a fact and a contact, and asks with both numbers before it removes it", async () => {
    const { user, folder } = await open(DATA, "closed", "platforms");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);

    expect(
      screen.getByText(
        "Noch keine Plattformen. Füge die erste hinzu, zum Beispiel einen Vermittler oder ein Portal.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Plattform hinzufügen" }));
    await user.type(screen.getByLabelText("Name der Plattform"), "Muster Vermittlung");
    await save(user);
    await user.click(
      screen.getByRole("button", { name: "Angabe zu Muster Vermittlung hinzufügen" }),
    );
    await user.type(screen.getByLabelText("Bezeichnung"), "Gebühr");
    await user.type(screen.getByLabelText("Wert"), "5 %");
    await save(user);
    await user.click(
      screen.getByRole("button", { name: "Kontakt zu Muster Vermittlung hinzufügen" }),
    );
    await user.type(screen.getByLabelText("Name"), "Ben Muster");
    await save(user);

    expect(group("Muster Vermittlung").getByText("5 %")).toBeInTheDocument();
    expect(group("Muster Vermittlung").getByText("Ben Muster")).toBeInTheDocument();
    await waitFor(() => {
      expect(savedData(folder)?.platforms).toMatchObject([
        {
          title: "Muster Vermittlung",
          facts: [{ label: "Gebühr", value: "5 %" }],
          contacts: [{ name: "Ben Muster", reference: false }],
        },
      ]);
    });
    expect(savedData(folder)?.clients).toEqual([]);

    await pickInMenu(user, "Muster Vermittlung", "Löschen");
    expect(confirm).toHaveBeenCalledWith(
      "Plattform „Muster Vermittlung“ mit ihrer Angabe und 1 Kontakt löschen?",
    );
    expect(groupTitles()).toEqual([]);
  });
});
