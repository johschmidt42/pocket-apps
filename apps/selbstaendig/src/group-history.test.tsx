import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ListName } from "./facts.ts";
import { FactListView } from "./fact-list-view.tsx";
import { DataFileProvider, type Business, type Fact, type Group } from "./schema.ts";
import { formatDay, todayIso } from "./values.ts";

const FILE = "selbstaendig/selbstaendig.json";

function fact(id: string, label: string, value: string, more: Partial<Fact> = {}): Fact {
  return { id, label, value, validFrom: null, note: "", documents: [], earlier: [], ...more };
}

const OFFICE: Group = {
  id: "office",
  title: "Finanzamt",
  validFrom: "2026-10-27",
  facts: [
    fact("name", "Name", "Finanzamt Musterstadt"),
    fact("iban", "IBAN", "DE02120300000000202051"),
  ],
  earlier: [
    {
      id: "s1",
      validFrom: "2023-12-05",
      facts: [
        fact("old-name", "Name", "Finanzamt Altstadt"),
        fact("old-iban", "IBAN", "DE89370400440532013000"),
      ],
    },
  ],
};

const BANK: Group = {
  id: "bank",
  title: "Geschäftskonto",
  validFrom: null,
  facts: [fact("bank-name", "Bank", "Musterbank"), fact("bic", "BIC", "")],
  earlier: [],
};

const EMPTY: Group = {
  id: "card",
  title: "Kreditkarte",
  validFrom: null,
  facts: [fact("card-bank", "Bank", "")],
  earlier: [],
};

const DATA: Business = {
  groups: [OFFICE, BANK, EMPTY],
  clients: [],
  platforms: [],
  projects: [],
  applications: [],
};

const HEADINGS = { groups: "Stammdaten", clients: "Kunden", platforms: "Plattformen" };

/** Opens the list and each of its groups. `edit`: also starts to change each group. */
async function open(data: Business, edit?: "edit", list: ListName = "groups") {
  const folder = createMemoryFolder();
  const text = JSON.stringify({
    app: "selbstaendig",
    schemaVersion: 4,
    savedWith: "4.0",
    savedAt: "2026-12-08T12:00:00.000Z",
    data,
  });
  folder.files.set(FILE, { text, lastModified: 1 });
  const user = userEvent.setup();
  render(
    <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
      <FactListView list={list} />
    </DataFileProvider>,
  );
  await screen.findByRole("heading", { level: 2, name: HEADINGS[list] });
  for (const heading of screen.queryAllByRole("heading", { level: 3 })) {
    await user.click(within(heading).getByRole("button"));
  }
  if (edit) {
    for (const button of screen.queryAllByRole("button", {
      name: /^(Gruppe|Kunden) .+ bearbeiten$/,
    })) {
      await user.click(button);
    }
  }
  return { user, folder };
}

function group(title: string) {
  return within(screen.getByRole("group", { name: title }));
}

/** The texts of the items of the history of a group. */
function historyItems(title: string): (string | null)[] {
  return within(group(title).getByRole("list", { name: "Verlauf" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

function savedGroup(
  folder: ReturnType<typeof createMemoryFolder>,
  title: string,
): Group | undefined {
  const text = folder.files.get(FILE)?.text;
  if (text === undefined) return undefined;
  return (JSON.parse(text) as { data: Business }).data.groups.find((item) => item.title === title);
}

describe("GroupHistory", () => {
  it("shows the state of today and the earlier state of a group, closed first", async () => {
    await open(DATA);

    expect(group("Finanzamt").getByRole("heading", { level: 4, name: "Verlauf" })).toBeVisible();
    expect(historyItems("Finanzamt")).toEqual([
      "Aktuellseit 27.10.2026",
      "05.12.2023 bis 27.10.2026Finanzamt Altstadt · DE89 3704 0044 0532 0130 00",
    ]);
    expect(
      group("Finanzamt").getByRole("button", { name: /^05.12.2023 bis 27.10.2026/ }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(group("Finanzamt").queryByRole("button", { name: "Beginn" })).toBeNull();
  });

  it("shows no history for a group without earlier states, and none for a client", async () => {
    await open({
      ...DATA,
      clients: [{ ...BANK, id: "c1", title: "Muster GmbH", contacts: [], documents: [] }],
    });

    expect(group("Geschäftskonto").queryByRole("heading", { name: "Verlauf" })).toBeNull();
  });

  it("shows no history for a client, also while the user changes it", async () => {
    await open(
      {
        ...DATA,
        clients: [{ ...OFFICE, id: "c1", title: "Muster GmbH", contacts: [], documents: [] }],
      },
      "edit",
      "clients",
    );

    expect(group("Muster GmbH").getByRole("button", { name: "Fertig" })).toBeVisible();
    expect(group("Muster GmbH").queryByRole("heading", { name: "Verlauf" })).toBeNull();
  });

  it("shows all facts of an earlier state after a click, with the buttons to copy them", async () => {
    const { user } = await open(DATA);
    const toggle = group("Finanzamt").getByRole("button", { name: /^05.12.2023 bis 27.10.2026/ });

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(group("Finanzamt").getByText("Finanzamt Altstadt")).toBeVisible();
    expect(group("Finanzamt").getByText("DE89 3704 0044 0532 0130 00")).toBeVisible();
    expect(group("Finanzamt").getAllByRole("button", { name: "IBAN kopieren" })).toHaveLength(2);
    expect(group("Finanzamt").queryByRole("button", { name: /^Stand .+ löschen$/ })).toBeNull();

    await user.click(toggle);
    expect(group("Finanzamt").queryByText("Finanzamt Altstadt")).toBeNull();
  });

  it("offers the history of a group without earlier states while the user changes it", async () => {
    await open(DATA, "edit");

    expect(group("Geschäftskonto").getByRole("heading", { name: "Verlauf" })).toBeVisible();
    expect(group("Geschäftskonto").getByText(/^Noch keine früheren Stände\./)).toBeVisible();
    expect(
      group("Geschäftskonto").getByRole("button", { name: "Wechsel bei Geschäftskonto eintragen" }),
    ).toBeVisible();
    // A group without a value has nothing to keep.
    expect(group("Kreditkarte").queryByRole("button", { name: /^Wechsel bei/ })).toBeNull();
    expect(
      group("Kreditkarte").getByRole("button", {
        name: "Früheren Stand von Kreditkarte nachtragen",
      }),
    ).toBeVisible();
  });

  it("keeps the facts of today as an earlier state after a change of the whole entry", async () => {
    const { user, folder } = await open(DATA, "edit");

    await user.click(
      group("Geschäftskonto").getByRole("button", { name: "Wechsel bei Geschäftskonto eintragen" }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Wechsel eintragen" }));
    expect(dialog.getByText(/^Die Angaben von „Geschäftskonto“ bleiben/)).toBeVisible();
    expect(dialog.getByLabelText("Neu seit (optional)")).toHaveValue(todayIso());
    await user.clear(dialog.getByLabelText("Neu seit (optional)"));
    await user.type(dialog.getByLabelText("Neu seit (optional)"), "2026-11-01");
    await user.click(dialog.getByRole("button", { name: "Wechsel eintragen" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(historyItems("Geschäftskonto")).toEqual([
      "Aktuellseit 01.11.2026Beginn",
      "bis 01.11.2026Musterbank",
    ]);
    expect(group("Geschäftskonto").getAllByText("Noch nicht eingetragen")).toHaveLength(2);
    await waitFor(() => {
      expect(savedGroup(folder, "Geschäftskonto")).toMatchObject({
        validFrom: "2026-11-01",
        facts: [
          { label: "Bank", value: "" },
          { label: "BIC", value: "" },
        ],
        earlier: [{ validFrom: null, facts: BANK.facts }],
      });
    });
    const saved = savedGroup(folder, "Geschäftskonto");
    expect(saved?.facts.map((item) => item.id)).not.toContain("bank-name");
  });

  it("starts a change today, and without a day when the user empties the field", async () => {
    const { user, folder } = await open(DATA, "edit");

    await user.click(
      group("Geschäftskonto").getByRole("button", { name: "Wechsel bei Geschäftskonto eintragen" }),
    );
    await user.clear(screen.getByLabelText("Neu seit (optional)"));
    await user.click(screen.getByRole("button", { name: "Wechsel eintragen" }));

    expect(historyItems("Geschäftskonto")).toEqual(["AktuellBeginn", "FrüherMusterbank"]);
    await waitFor(() => {
      expect(savedGroup(folder, "Geschäftskonto")).toMatchObject({ validFrom: null });
    });

    await user.click(
      group("Finanzamt").getByRole("button", { name: "Wechsel bei Finanzamt eintragen" }),
    );
    await user.click(screen.getByRole("button", { name: "Wechsel eintragen" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Finanzamt")).toMatchObject({
        validFrom: todayIso(),
        earlier: [{ validFrom: "2026-10-27", facts: OFFICE.facts }, { id: "s1" }],
      });
    });
    expect(historyItems("Finanzamt")[1]).toBe(
      `27.10.2026 bis ${formatDay(todayIso())}Finanzamt Musterstadt · DE02 1203 0000 0000 2020 51`,
    );
  });

  it("refuses a change that starts before the state of today, and closes with Escape", async () => {
    const { user, folder } = await open(DATA, "edit");
    const before = folder.files.get(FILE)?.text;

    await user.click(
      group("Finanzamt").getByRole("button", { name: "Wechsel bei Finanzamt eintragen" }),
    );
    await user.clear(screen.getByLabelText("Neu seit (optional)"));
    await user.type(screen.getByLabelText("Neu seit (optional)"), "2026-10-26");
    expect(screen.queryByText(/^Der Stand davor gilt seit/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Wechsel eintragen" }));

    expect(
      screen.getByText(
        "Der Stand davor gilt seit 27.10.2026. Wähle diesen Tag oder einen späteren.",
      ),
    ).toBeVisible();
    expect(screen.getByLabelText("Neu seit (optional)")).toBeInvalid();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(folder.files.get(FILE)?.text).toBe(before);
  });

  it("starts a change on the first day of the state of today, if that day is in the future", async () => {
    const later: Group = { ...BANK, validFrom: "2999-01-01" };
    const { user, folder } = await open({ ...DATA, groups: [later] }, "edit");

    await user.click(
      group("Geschäftskonto").getByRole("button", { name: "Wechsel bei Geschäftskonto eintragen" }),
    );
    expect(screen.getByLabelText("Neu seit (optional)")).toHaveValue("2999-01-01");
    await user.click(screen.getByRole("button", { name: "Wechsel eintragen" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Geschäftskonto")).toMatchObject({
        validFrom: "2999-01-01",
        earlier: [{ validFrom: "2999-01-01" }],
      });
    });
  });

  it("adds an earlier state that the user fills in later, and opens it", async () => {
    const { user, folder } = await open(DATA, "edit");

    await user.click(
      group("Geschäftskonto").getByRole("button", {
        name: "Früheren Stand von Geschäftskonto nachtragen",
      }),
    );

    const toggle = group("Geschäftskonto").getByRole("button", { name: "Früher" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await waitFor(() => {
      expect(savedGroup(folder, "Geschäftskonto")).toMatchObject({
        facts: BANK.facts,
        earlier: [
          {
            validFrom: null,
            facts: [
              { label: "Bank", value: "" },
              { label: "BIC", value: "" },
            ],
          },
        ],
      });
    });

    // The first button "Bank bearbeiten" is the fact of today, the second that of the new state.
    await user.click(
      group("Geschäftskonto").getAllByRole("button", { name: "Bank bearbeiten" })[1]!,
    );
    await user.type(screen.getByLabelText("Wert"), "Alte Bank");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Geschäftskonto")?.earlier[0]?.facts[0]).toMatchObject({
        label: "Bank",
        value: "Alte Bank",
      });
    });
    expect(savedGroup(folder, "Geschäftskonto")?.facts).toEqual(BANK.facts);

    await user.click(toggle);
    expect(historyItems("Geschäftskonto")).toEqual(["AktuellBeginn", "FrüherAlte Bank"]);
  });

  it("adds a fact to an earlier state", async () => {
    const { user, folder } = await open(DATA, "edit");
    await user.click(
      group("Finanzamt").getByRole("button", { name: /^05.12.2023 bis 27.10.2026/ }),
    );

    await user.click(
      group("Finanzamt").getByRole("button", {
        name: "Angabe zum Stand 05.12.2023 bis 27.10.2026 hinzufügen",
      }),
    );
    const dialog = within(screen.getByRole("dialog", { name: "Neue Angabe" }));
    expect(
      dialog.getByText("Die Angabe kommt in die Gruppe „Finanzamt (05.12.2023 bis 27.10.2026)“."),
    ).toBeVisible();
    await user.type(dialog.getByLabelText("Bezeichnung"), "Telefon");
    await user.type(dialog.getByLabelText("Wert"), "0123 456-0");
    await user.click(dialog.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Finanzamt")?.earlier[0]?.facts.map((item) => item.label)).toEqual([
        "Name",
        "IBAN",
        "Telefon",
      ]);
    });
    expect(savedGroup(folder, "Finanzamt")?.facts).toEqual(OFFICE.facts);
    expect(group("Finanzamt").getByText("0123 456-0")).toBeVisible();
  });

  it("changes the first day of the state of today and of an earlier state", async () => {
    const { user, folder } = await open(DATA, "edit");

    await user.click(
      group("Finanzamt").getByRole("button", { name: "Beginn des aktuellen Stands ändern" }),
    );
    const day = () => screen.getByLabelText("Gilt seit (optional)");
    expect(screen.getByRole("dialog", { name: "Beginn ändern" })).toBeVisible();
    expect(day()).toHaveValue("2026-10-27");
    await user.clear(day());
    await user.type(day(), "2023-12-04");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(
      screen.getByText(
        "Der Stand davor gilt seit 05.12.2023. Wähle diesen Tag oder einen späteren.",
      ),
    ).toBeVisible();
    await user.clear(day());
    await user.type(day(), "2026-11-01");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Finanzamt")).toMatchObject({ validFrom: "2026-11-01" });
    });

    await user.click(
      group("Finanzamt").getByRole("button", { name: /^05.12.2023 bis 01.11.2026/ }),
    );
    await user.click(
      group("Finanzamt").getByRole("button", {
        name: "Beginn des Stands 05.12.2023 bis 01.11.2026 ändern",
      }),
    );
    expect(day()).toHaveValue("2023-12-05");
    await user.clear(day());
    await user.type(day(), "2026-11-02");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(
      screen.getByText(
        "Der nächste Stand gilt seit 01.11.2026. Wähle diesen Tag oder einen früheren.",
      ),
    ).toBeVisible();
    await user.clear(day());
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitFor(() => {
      expect(savedGroup(folder, "Finanzamt")?.earlier[0]).toMatchObject({ validFrom: null });
    });
    expect(group("Finanzamt").getByRole("button", { name: "bis 01.11.2026" })).toBeVisible();
  });

  it("removes an earlier state only after the user confirms", async () => {
    const { user, folder } = await open(DATA, "edit");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(
      group("Finanzamt").getByRole("button", { name: /^05.12.2023 bis 27.10.2026/ }),
    );

    const remove = group("Finanzamt").getByRole("button", {
      name: "Stand 05.12.2023 bis 27.10.2026 löschen",
    });
    await user.click(remove);

    expect(confirm).toHaveBeenCalledWith(
      "Früheren Stand „05.12.2023 bis 27.10.2026“ mit 2 Angaben löschen?",
    );
    expect(group("Finanzamt").getByText("Finanzamt Altstadt")).toBeVisible();

    confirm.mockReturnValue(true);
    await user.click(remove);

    await waitFor(() => {
      expect(savedGroup(folder, "Finanzamt")).toMatchObject({ earlier: [], facts: OFFICE.facts });
    });
    expect(group("Finanzamt").getByText(/^Noch keine früheren Stände\./)).toBeVisible();
  });

  it("asks with the right word before it removes a state with one fact, and shows an empty state", async () => {
    const one: Group = {
      ...OFFICE,
      earlier: [
        { id: "s1", validFrom: null, facts: [fact("old-name", "Name", "")] },
        { id: "s0", validFrom: null, facts: [] },
      ],
    };
    const { user } = await open({ ...DATA, groups: [one] }, "edit");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const toggles = group("Finanzamt").getAllByRole("button", { name: /Noch nichts eingetragen$/ });
    expect(toggles.map((toggle) => toggle.textContent)).toEqual([
      "bis 27.10.2026Noch nichts eingetragen",
      "FrüherNoch nichts eingetragen",
    ]);

    await user.click(toggles[0]!);
    await user.click(
      group("Finanzamt").getByRole("button", { name: "Stand bis 27.10.2026 löschen" }),
    );
    expect(confirm).toHaveBeenCalledWith("Früheren Stand „bis 27.10.2026“ mit 1 Angabe löschen?");

    await user.click(toggles[1]!);
    expect(group("Finanzamt").getByText("Dieser Stand hat noch keine Angaben.")).toBeVisible();
  });
});
