import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BOOK, CAR, MONITOR, testData, WORK } from "./test-data.ts";
import { dataOfThisYear, openApp, savedData, THIS_YEAR, waitForSaved } from "./test-app.tsx";

describe("the main page", () => {
  it("shows the sum, the lump sum, the categories and the receipts of this year", async () => {
    await openApp();

    expect(screen.getByRole("heading", { level: 2, name: String(THIS_YEAR) })).toBeInTheDocument();
    expect(screen.getByText("469,79 €")).toBeInTheDocument();
    expect(screen.getByText("2 Belege")).toBeInTheDocument();
    expect(
      screen.getByText("Noch 760,21 € bis zum Pauschbetrag von 1.230,00 €"),
    ).toBeInTheDocument();
    const sums = screen.getByRole("list", { name: "Summen nach Kategorie" });
    expect(
      within(sums)
        .getAllByRole("listitem")
        .map((item) => item.textContent.replace(/\s/g, " ")),
    ).toEqual(["Arbeitsmittel419,80 €", "Fachliteratur49,99 €"]);
    const rows = screen.getAllByRole("button", { name: /Fachbuch|Monitor/ });
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("Monitor und Tastatur"),
      expect.stringContaining("Fachbuch TypeScript"),
    ]);
    expect(within(rows[1]!).getByLabelText("mit Datei")).toBeInTheDocument();
  });

  it("goes to the year before and back", async () => {
    const { user } = await openApp();
    expect(screen.getByRole("button", { name: "Jahr danach" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Jahr davor" }));
    expect(
      screen.getByRole("heading", { level: 2, name: String(THIS_YEAR - 1) }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 Beleg")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Fachbuch React/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jahr davor" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Jahr danach" }));
    expect(screen.getByRole("heading", { level: 2, name: String(THIS_YEAR) })).toBeInTheDocument();
  });

  it("shows another group without a lump sum, and an empty year", async () => {
    const { user } = await openApp();

    await user.click(screen.getByRole("radio", { name: "Auto" }));
    expect(screen.getByText(`Noch keine Belege in Auto ${String(THIS_YEAR)}.`)).toBeInTheDocument();
    expect(screen.queryByText(/Pauschbetrag/)).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Summen nach Kategorie" })).not.toBeInTheDocument();
  });

  it("says when the receipts pay off, and hides the groups with only one group", async () => {
    const big = { ...MONITOR, items: [{ ...MONITOR.items[0], amountCents: 150_000 }] };
    await openApp({ data: dataOfThisYear({ groups: [WORK], receipts: [big as typeof MONITOR] }) });

    expect(screen.getByText("Lohnt sich")).toBeInTheDocument();
    expect(screen.getByText("270,00 € über dem Pauschbetrag von 1.230,00 €")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("shows a full bar for a lump sum of 0 €", async () => {
    const group = { ...WORK, allowances: [{ year: 2000, amountCents: 0 }] };
    await openApp({ data: { groups: [group], receipts: [] } });
    expect(screen.getByRole("progressbar", { name: "Anteil am Pauschbetrag" })).toBeInTheDocument();
    expect(screen.getByText("Noch 0,00 € bis zum Pauschbetrag von 0,00 €")).toBeInTheDocument();
  });
});

describe("the page Gruppen", () => {
  it("adds and renames a group and a category, and goes back", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Gruppen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Gruppen" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Gruppe" }));
    await user.type(screen.getByLabelText("Name der Gruppe"), "Haus");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByRole("heading", { level: 3, name: "Haus" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Haus umbenennen" }));
    const name = screen.getByLabelText("Name der Gruppe");
    await user.clear(name);
    await user.type(name, "Wohnung");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByRole("heading", { level: 3, name: "Wohnung" })).toBeInTheDocument();

    const flat = screen.getByRole("region", { name: "Wohnung" });
    await user.click(within(flat).getByRole("button", { name: "Kategorie" }));
    await user.type(screen.getByLabelText("Name der Kategorie"), "Strom");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await user.click(within(flat).getByRole("button", { name: "Allgemein umbenennen" }));
    const category = screen.getByLabelText("Name der Kategorie");
    await user.clear(category);
    await user.type(category, "Miete");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitForSaved(folder, (data) => {
      expect(data.groups[2]?.name).toBe("Wohnung");
      expect(data.groups[2]?.categories.map((item) => item.name)).toEqual(["Miete", "Strom"]);
    });

    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByRole("radio", { name: "Wohnung" })).toBeInTheDocument();
  });

  it("sorts the groups and the categories with the arrow keys on the grips", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Gruppen" }));

    screen.getByRole("button", { name: "Auto verschieben" }).focus();
    await user.keyboard("{ArrowUp}");
    screen.getByRole("button", { name: "Sonstiges verschieben" }).focus();
    await user.keyboard("{ArrowUp}");

    await waitForSaved(folder, (data) => {
      expect(data.groups.map((group) => group.name)).toEqual(["Auto", "Werbungskosten"]);
      expect(data.groups[1]?.categories.map((category) => category.name)).toEqual([
        "Arbeitsmittel",
        "Sonstiges",
        "Fachliteratur",
      ]);
    });
  });

  it("closes the name dialogs without a change", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Gruppen" }));
    for (const button of ["Gruppe", "Auto umbenennen", "Tanken umbenennen"]) {
      await user.click(screen.getAllByRole("button", { name: button })[0]!);
      await user.keyboard("{Escape}");
    }
    await user.click(screen.getAllByRole("button", { name: "Kategorie" })[1]!);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(savedData(folder).groups).toEqual(testData().groups);
  });

  it("removes a category and a group only when they are empty", async () => {
    const alert = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Gruppen" }));

    await user.click(screen.getByRole("button", { name: "Fachliteratur löschen" }));
    expect(alert).toHaveBeenLastCalledWith(
      "„Fachliteratur“ kann nicht weg. Die Kategorie hat 2 Positionen.",
    );
    await user.click(screen.getByRole("button", { name: "Werbungskosten löschen" }));
    expect(alert).toHaveBeenLastCalledWith(
      "„Werbungskosten“ kann nicht weg. Die Gruppe hat 3 Belege.",
    );

    confirm.mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "Sonstiges löschen" }));
    expect(screen.getByRole("button", { name: "Sonstiges löschen" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sonstiges löschen" }));
    expect(screen.queryByRole("button", { name: "Sonstiges löschen" })).not.toBeInTheDocument();

    confirm.mockReturnValueOnce(false);
    await user.click(screen.getByRole("button", { name: "Auto löschen" }));
    expect(screen.getByRole("heading", { level: 3, name: "Auto" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Auto löschen" }));
    expect(screen.queryByRole("heading", { level: 3, name: "Auto" })).not.toBeInTheDocument();

    await waitForSaved(folder, (data) => {
      expect(data.groups.map((group) => group.name)).toEqual(["Werbungskosten"]);
      expect(data.groups[0]?.categories).toHaveLength(2);
    });
  });

  it("sets and removes a lump sum, and checks the year and the amount", async () => {
    const { user, folder } = await openApp({
      data: { groups: [WORK, CAR], receipts: [BOOK] },
    });
    await user.click(screen.getByRole("button", { name: "Gruppen" }));
    const car = screen.getByRole("region", { name: "Auto" });
    const year = within(car).getByLabelText("Ab Jahr");
    const amount = within(car).getByLabelText("Betrag in €");

    await user.clear(year);
    await user.type(year, "1999");
    await user.click(within(car).getByRole("button", { name: "Setzen" }));
    expect(within(car).getByRole("alert")).toHaveTextContent(
      "Gib ein Jahr zwischen 2000 und 2100 ein.",
    );

    await user.clear(year);
    await user.type(year, "2024");
    await user.type(amount, "viel");
    await user.click(within(car).getByRole("button", { name: "Setzen" }));
    expect(within(car).getByRole("alert")).toHaveTextContent("Gib einen Betrag ein");

    await user.clear(amount);
    await user.type(amount, "-5");
    await user.click(within(car).getByRole("button", { name: "Setzen" }));
    expect(within(car).getByRole("alert")).toBeInTheDocument();

    await user.clear(amount);
    await user.type(amount, "500");
    await user.click(within(car).getByRole("button", { name: "Setzen" }));
    expect(within(car).queryByRole("alert")).not.toBeInTheDocument();
    expect(within(car).getByText("500,00 €")).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.groups[1]?.allowances).toEqual([{ year: 2024, amountCents: 50_000 }]);
    });

    await user.click(within(car).getByRole("button", { name: "Pauschbetrag ab 2024 löschen" }));
    await waitForSaved(folder, (data) => {
      expect(data.groups[1]?.allowances).toEqual([]);
    });
  });
});
