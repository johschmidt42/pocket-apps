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
  return { id, label, value, validFrom: null, link: "", note: "", earlier: [], ...more };
}

const DATA: Business = {
  clients: [],
  platforms: [],
  projects: [],
  groups: [
    {
      id: "tax",
      title: "Steuer",
      validFrom: null,
      earlier: [],
      facts: [
        fact("vat", "Umsatzsteuer-ID", "DE123456789", {
          validFrom: "2024-01-23",
          link: "https://www.bzst.de/",
          note: "vom Bundeszentralamt",
        }),
        fact("number", "Steuernummer", "257/123/45678", {
          validFrom: "2024-02-01",
          earlier: [
            {
              id: "old-2",
              value: "222/222/22222",
              validFrom: "2023-01-01",
              link: "https://1drv.ms/b/alter-bescheid",
              note: "Bescheid vom alten Finanzamt",
            },
            { id: "old-1", value: "111/111/11111", validFrom: null, link: "", note: "" },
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
    schemaVersion: 2,
    savedWith: "2.0",
    savedAt: "2026-12-07T12:00:00.000Z",
    data,
  });
}

const HEADINGS = { groups: "Stammdaten", clients: "Kunden", platforms: "Plattformen" };

/**
 * Opens the app, then each group, and starts to change each group. Without `data`, the folder has no file: the app shows the
 * preset groups. `closed` leaves the groups as the app shows them first.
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
    for (const button of screen.queryAllByRole("button", {
      name: /^(Gruppe|Kunden|Plattform) .+ bearbeiten$/,
    })) {
      await user.click(button);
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
    expect(group("Steuer").getByText("DE123456789 · 257/123/45678")).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText("1 offen")).toBeInTheDocument();
    expect(group("Steuer").queryByText(/offen$/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    expect(group("Steuer").getByText("DE123456789")).toBeInTheDocument();
    expect(group("Steuer").queryByText("DE123456789 · 257/123/45678")).toBeNull();
    expect(screen.queryByRole("button", { name: "IBAN bearbeiten" })).toBeNull();

    await user.click(screen.getByRole("button", { name: /^Geschäftskonto \d/ }));
    expect(group("Geschäftskonto").getByText("DE02 1203 0000 0000 2020 51")).toBeInTheDocument();
    expect(group("Steuer").getByText("DE123456789")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));
    await waitFor(() => {
      expect(screen.queryByText("DE123456789")).toBeNull();
    });
  });

  it("shows the buttons that change a group only after a click on Bearbeiten", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer \d/ }));

    expect(
      group("Steuer").getByRole("button", { name: "Umsatzsteuer-ID kopieren" }),
    ).toBeInTheDocument();
    expect(
      group("Steuer").getByRole("link", { name: "Umsatzsteuer-ID: Link öffnen" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Gruppe Steuer löschen" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));
    expect(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Angabe zu Steuer hinzufügen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gruppe Steuer umbenennen" })).toBeInTheDocument();

    await user.click(group("Steuer").getByRole("button", { name: "Fertig" }));
    expect(screen.queryByRole("button", { name: "Umsatzsteuer-ID bearbeiten" })).toBeNull();
    expect(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" })).toBeInTheDocument();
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

  it("shows the first day, the note and the link of a fact", async () => {
    await open(DATA);

    expect(group("Steuer").getByText("seit 23.01.2024")).toBeInTheDocument();
    expect(group("Steuer").getByText("vom Bundeszentralamt")).toBeInTheDocument();
    const link = group("Steuer").getByRole("link", { name: "Umsatzsteuer-ID: Link öffnen" });
    expect(link).toHaveTextContent("bzst.de");
    expect(link).toHaveAttribute("href", "https://www.bzst.de/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText("6 von 7 Angaben eingetragen")).toBeInTheDocument();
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

  it("shows the earlier values with their time, note and link after a click on the history", async () => {
    const { user } = await open(DATA);
    const toggle = group("Steuer").getByRole("button", { name: "Verlauf (2)" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);

    const [newer, older] = within(
      screen.getByRole("list", { name: "Frühere Werte: Steuernummer" }),
    ).getAllByRole("listitem");
    expect(newer).toHaveTextContent("01.01.2023 bis 01.02.2024");
    expect(newer).toHaveTextContent("222/222/22222");
    // An earlier value shows its own note and the link to its own document.
    expect(newer).toHaveTextContent("Bescheid vom alten Finanzamt");
    expect(
      within(newer!).getByRole("link", { name: "Früherer Wert 222/222/22222: Link öffnen" }),
    ).toHaveAttribute("href", "https://1drv.ms/b/alter-bescheid");
    expect(older).toHaveTextContent("bis 01.01.2023");
    expect(older).toHaveTextContent("111/111/11111");
    expect(within(older!).queryByRole("link")).toBeNull();
    await user.click(toggle);
    expect(screen.queryByRole("list", { name: "Frühere Werte: Steuernummer" })).toBeNull();
  });

  it("keeps the old value in the history after a real change", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "IBAN bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByLabelText("Alten Wert im Verlauf behalten")).toBeNull();
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE89370400440532013000");
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
    // A change starts today, if the fact had no other day.
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue(todayIso());
    await save(user);

    expect(group("Geschäftskonto").getByText("DE89 3704 0044 0532 0130 00")).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText(`seit ${formatDay(todayIso())}`)).toBeInTheDocument();
    await user.click(group("Geschäftskonto").getByRole("button", { name: "Verlauf (1)" }));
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
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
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
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
    expect(dialog.getByLabelText("Gilt seit (optional)")).toHaveValue(todayIso());
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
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
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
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
    expect(group("Steuer").getByRole("button", { name: "Verlauf (3)" })).toBeInTheDocument();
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
    await user.click(group("Steuer").getByRole("button", { name: "Verlauf (2)" }));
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

  it("moves the link and the note of the old value into the history after a real change", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Umsatzsteuer-ID bearbeiten" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByLabelText("Link (optional)")).toHaveValue("https://www.bzst.de/");
    await user.clear(dialog.getByLabelText("Wert"));
    await user.type(dialog.getByLabelText("Wert"), "DE999999999");
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
    // The link and the note belong to the old value. The new value starts without them.
    expect(dialog.getByLabelText("Link (optional)")).toHaveValue("");
    expect(dialog.getByLabelText("Notiz (optional)")).toHaveValue("");
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
    expect(dialog.getByLabelText("Link (optional)")).toHaveValue("https://www.bzst.de/");
    expect(dialog.getByLabelText("Notiz (optional)")).toHaveValue("vom Bundeszentralamt");
    await user.click(dialog.getByLabelText("Alten Wert im Verlauf behalten"));
    await user.type(dialog.getByLabelText("Link (optional)"), "example.com/neu");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "neuer Bescheid");
    await save(user);

    await waitFor(() => {
      expect(savedFact(folder, "Umsatzsteuer-ID")).toMatchObject({
        value: "DE999999999",
        link: "https://example.com/neu",
        note: "neuer Bescheid",
        earlier: [
          {
            value: "DE123456789",
            validFrom: "2024-01-23",
            link: "https://www.bzst.de/",
            note: "vom Bundeszentralamt",
          },
        ],
      });
    });
  });

  it("shows the button to change an earlier value only while the user changes the group", async () => {
    const { user } = await open(DATA, "closed");
    await user.click(screen.getByRole("button", { name: /^Steuer / }));
    await user.click(group("Steuer").getByRole("button", { name: "Verlauf (2)" }));

    expect(screen.queryByRole("button", { name: /^Früheren Wert .+ bearbeiten$/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer bearbeiten" }));

    expect(screen.getAllByRole("button", { name: /^Früheren Wert .+ bearbeiten$/ })).toHaveLength(
      2,
    );
  });

  it("adds a link, a note and a first day to an earlier value", async () => {
    const { user, folder } = await open(DATA);
    await user.click(group("Steuer").getByRole("button", { name: "Verlauf (2)" }));

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 111/111/11111 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Früheren Wert bearbeiten" }));
    expect(dialog.getByText(/Ein früherer Wert der Angabe „Steuernummer“/)).toBeInTheDocument();
    expect(dialog.getByLabelText("Wert")).toHaveValue("111/111/11111");
    expect(dialog.getByLabelText("Galt seit (optional)")).toHaveValue("");
    await user.type(dialog.getByLabelText("Galt seit (optional)"), "2020-05-01");
    await user.type(dialog.getByLabelText("Link (optional)"), "https://1drv.ms/b/erster-bescheid");
    await user.type(dialog.getByLabelText("Notiz (optional)"), " Erster Bescheid ");
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    const item = within(
      within(screen.getByRole("list", { name: "Frühere Werte: Steuernummer" })).getAllByRole(
        "listitem",
      )[1]!,
    );
    expect(item.getByText("01.05.2020 bis 01.01.2023")).toBeInTheDocument();
    expect(item.getByText("Erster Bescheid")).toBeInTheDocument();
    expect(
      item.getByRole("link", { name: "Früherer Wert 111/111/11111: Link öffnen" }),
    ).toHaveAttribute("href", "https://1drv.ms/b/erster-bescheid");
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier).toEqual([
        DATA.groups[0]?.facts[1]?.earlier[0],
        {
          id: "old-1",
          value: "111/111/11111",
          validFrom: "2020-05-01",
          link: "https://1drv.ms/b/erster-bescheid",
          note: "Erster Bescheid",
        },
      ]);
    });
  });

  it("refuses an earlier value without a value, with a wrong link or with a wrong day", async () => {
    const { user, folder } = await open(DATA);
    await user.click(group("Steuer").getByRole("button", { name: "Verlauf (2)" }));

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    const dialog = within(screen.getByRole("dialog"));
    await user.clear(dialog.getByLabelText("Wert"));
    await user.clear(dialog.getByLabelText("Galt seit (optional)"));
    await user.type(dialog.getByLabelText("Galt seit (optional)"), "2024-03-01");
    await user.clear(dialog.getByLabelText("Link (optional)"));
    await user.type(dialog.getByLabelText("Link (optional)"), "im Ordner");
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
    expect(dialog.getByText(/^Gib eine Web-Adresse ein/)).toBeInTheDocument();
    expect(dialog.getByLabelText("Link (optional)")).toBeInvalid();

    await user.type(dialog.getByLabelText("Wert"), "222/222/00000");
    await user.clear(dialog.getByLabelText("Galt seit (optional)"));
    await user.clear(dialog.getByLabelText("Link (optional)"));
    await save(user);

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => {
      expect(savedFact(folder, "Steuernummer")?.earlier[0]).toEqual({
        id: "old-2",
        value: "222/222/00000",
        validFrom: null,
        link: "",
        note: "Bescheid vom alten Finanzamt",
      });
    });
  });

  it("removes an earlier value after the user confirms", async () => {
    const { user, folder } = await open(DATA);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(group("Steuer").getByRole("button", { name: "Verlauf (2)" }));

    await user.click(
      screen.getByRole("button", { name: "Früheren Wert 222/222/22222 bearbeiten" }),
    );
    await user.click(screen.getByRole("button", { name: "Früheren Wert löschen" }));
    expect(confirm).toHaveBeenCalledWith("Früheren Wert „222/222/22222“ löschen?");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Escape closes the dialog and changes nothing.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(group("Steuer").getByRole("button", { name: "Verlauf (2)" })).toBeInTheDocument();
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
    expect(group("Steuer").queryByRole("button", { name: /^Verlauf/ })).toBeNull();
  });

  it("adds a fact with a link to a group", async () => {
    const { user, folder } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Angabe zu Geschäftskonto hinzufügen" }));
    const dialog = within(screen.getByRole("dialog", { name: "Neue Angabe" }));
    expect(
      dialog.getByText("Die Angabe kommt in die Gruppe „Geschäftskonto“."),
    ).toBeInTheDocument();
    expect(dialog.queryByRole("button", { name: "Angabe löschen" })).toBeNull();
    await user.type(dialog.getByLabelText("Bezeichnung"), "Bank");
    await user.type(dialog.getByLabelText("Wert"), "Musterbank");
    await user.type(dialog.getByLabelText("Link (optional)"), "bank.example.com/konto");
    await user.type(dialog.getByLabelText("Notiz (optional)"), "seit der Gründung");
    await save(user);

    expect(group("Geschäftskonto").getByText("Musterbank")).toBeInTheDocument();
    expect(group("Geschäftskonto").getByText("seit der Gründung")).toBeInTheDocument();
    expect(
      group("Geschäftskonto").getByRole("link", { name: "Bank: Link öffnen" }),
    ).toHaveAttribute("href", "https://bank.example.com/konto");
    await waitFor(() => {
      expect(savedData(folder)?.groups[1]?.facts.map((item) => item.label)).toEqual([
        "IBAN",
        "BIC",
        "Bank",
      ]);
    });
  });

  it("asks for a label and a correct link before it saves", async () => {
    const { user } = await open(DATA);

    await user.click(screen.getByRole("button", { name: "Angabe zu Steuer hinzufügen" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText("Link (optional)"), "eine Seite");
    expect(dialog.queryByText("Gib eine Bezeichnung ein.")).toBeNull();
    await save(user);

    expect(dialog.getByText("Gib eine Bezeichnung ein.")).toBeInTheDocument();
    expect(
      dialog.getByText(
        "Gib eine Web-Adresse ein, zum Beispiel https://example.com, oder lass das Feld leer.",
      ),
    ).toBeInTheDocument();
    expect(dialog.getByLabelText("Bezeichnung")).toBeInvalid();

    await user.type(dialog.getByLabelText("Bezeichnung"), "Betriebsnummer");
    await user.clear(dialog.getByLabelText("Link (optional)"));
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
      group("Versicherungen").getByText(
        "Noch keine Angaben. Füge die erste mit „Bearbeiten“ und „Angabe“ hinzu.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Gruppe Geschäftskonto umbenennen" }));
    await user.clear(screen.getByLabelText("Name der Gruppe"));
    await user.type(screen.getByLabelText("Name der Gruppe"), "Konto");
    await save(user);
    await user.click(screen.getByRole("button", { name: "Gruppe Steuer löschen" }));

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

    await user.click(screen.getByRole("button", { name: "Gruppe Adresse löschen" }));
    expect(confirm).toHaveBeenCalledWith("Gruppe „Adresse“ mit ihrer Angabe löschen?");
    expect(groupTitles()).toEqual(["Adresse"]);

    await user.click(screen.getByRole("button", { name: "Gruppe hinzufügen" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Gruppe Adresse löschen" }));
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
    expect(
      group("Muster GmbH").getByText("Beispielplatz 1, 50679 Köln · example.com"),
    ).toBeInTheDocument();
    expect(group("Muster GmbH").getByText("1 offen")).toBeInTheDocument();
    expect(group("Beispiel AG").getByText("Noch nichts eingetragen")).toBeInTheDocument();
    expect(group("Beispiel AG").queryByText(/offen$/)).toBeNull();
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

    await user.click(screen.getByRole("button", { name: "Kunden Muster GmbH umbenennen" }));
    const renaming = within(screen.getByRole("dialog", { name: "Kunden umbenennen" }));
    await user.clear(renaming.getByLabelText("Name des Kunden"));
    await user.type(renaming.getByLabelText("Name des Kunden"), "Muster AG");
    await save(user);
    expect(groupTitles()).toEqual(["Muster AG"]);

    await user.click(screen.getByRole("button", { name: "Kunden Muster AG löschen" }));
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

  it("shows the contacts of a client to read, without the buttons that change them", async () => {
    const { user } = await open(
      {
        groups: DATA.groups,
        platforms: [],
        projects: [],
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
    expect(screen.queryByRole("button", { name: "Kontakt Ben Muster bearbeiten" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Kontakt zu Muster GmbH hinzufügen" })).toBeNull();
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

    await user.click(screen.getByRole("button", { name: "Plattform Muster Vermittlung löschen" }));
    expect(confirm).toHaveBeenCalledWith(
      "Plattform „Muster Vermittlung“ mit ihrer Angabe und 1 Kontakt löschen?",
    );
    expect(groupTitles()).toEqual([]);
  });
});
