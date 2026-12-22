import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { fakeAi, fakeObjectUrls, ok, openApp, waitForSaved } from "./test-app.tsx";
import { EDEKA } from "./test-data.ts";

/** The text with normal spaces. */
const plain = (element: HTMLElement) => element.textContent.replaceAll("\u00a0", " ");

/** jsdom has no layout: give each element a size, so that the timeline draws. */
function withLayout() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    ...{ x: 0, y: 0, top: 0, left: 0, right: 600, bottom: 400, width: 600, height: 400 },
    toJSON: () => ({}),
  });
}

describe("the main page", () => {
  it("invites to add the first purchase", async () => {
    await openApp({ data: { purchases: [] } });
    expect(
      screen.getByRole("heading", { level: 2, name: "Noch keine Einkäufe" }),
    ).toBeInTheDocument();
  });

  it("starts with the year of the newest purchase, its sum and its categories", async () => {
    const { user } = await openApp();
    expect(screen.getByRole("heading", { level: 2, name: "2022" })).toBeInTheDocument();
    expect(plain(screen.getByRole("main"))).toContain("6,56 €2 Einkäufe · im Schnitt 3,28 €");

    const produce = screen.getByRole("button", { name: /Obst & Gemüse/ });
    expect(plain(produce)).toBe("Obst & Gemüse55 %3,58 €");
    await user.click(produce);
    const products = screen.getByRole("list", { name: "Produkte: Obst & Gemüse" });
    expect(plain(within(products).getAllByRole("listitem")[0]!)).toBe(
      "Kohlrabi2 Mal, zuletzt Fr., 09.12.20221,88 €",
    );
  });

  it("changes the year, the month and the store", async () => {
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: "Jahr davor" }));
    expect(screen.getByRole("heading", { level: 2, name: "2021" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Lidl/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Jahr davor" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Jahr danach" }));

    await user.selectOptions(screen.getByLabelText("Monat"), "Oktober");
    expect(screen.getByText("1 Einkauf")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: "Dezember" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Laden"), "Lidl");
    expect(screen.getByText("Keine Einkäufe in Oktober 2022, Lidl.")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Monat"), "Ganzes Jahr");
    await user.selectOptions(screen.getByLabelText("Laden"), "Alle Läden");
    expect(screen.getByText(/2 Einkäufe/)).toBeInTheDocument();
  });

  it("opens a month and then a purchase from the timeline", async () => {
    withLayout();
    fakeObjectUrls();
    const { user } = await openApp();
    const timeline = screen.getByRole("group", { name: "Zeitstrahl" });
    await user.click(within(timeline).getByRole("button", { name: /^Dezember: 1 Einkauf/ }));
    expect(screen.getByLabelText("Monat")).toHaveValue("12");
    await user.click(within(timeline).getByRole("button", { name: /^Fr\., 09\.12\.2022: Edeka/ }));
    expect(screen.getByRole("heading", { level: 2, name: "Edeka" })).toBeInTheDocument();
  });

  it("answers a question with the purchases of the period", async () => {
    const ask = fakeAi(ok({ answer: "Für Obst: 3,58 €.", followUps: [], pageNotes: null }));
    const { user } = await openApp({ ask });
    await user.click(screen.getByRole("button", { name: "Frag die KI" }));
    await user.click(screen.getByRole("button", { name: "Wofür gebe ich am meisten aus?" }));
    expect(await screen.findByText("Für Obst: 3,58 €.")).toBeInTheDocument();
    expect(JSON.stringify(ask.mock.calls[0])).toContain("Shown period: 2022, alle Läden");
    await user.click(screen.getByRole("button", { name: /Close|Schließen/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("a purchase", () => {
  it("shows its items and its file, and goes with its file", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /^Edeka.*09\.12\.2022/ }));
    const items = screen.getByRole("list", { name: "Positionen" });
    expect(plain(within(items).getAllByRole("listitem")[0]!)).toBe(
      "ThunfischFleisch & Fisch · 2 × 1,49 €2,98 €",
    );
    expect(await screen.findByTitle("Beleg: Edeka, Fr., 09.12.2022")).toBeInTheDocument();
    expect(screen.queryByText(/Auf dem Bon stehen/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Edeka" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Einkauf bei Edeka vom Fr., 09.12.2022 löschen? Der Kassenbon wird auch gelöscht.",
    );
    await waitForSaved(folder, (data) => {
      expect(data.purchases.map((purchase) => purchase.id)).toEqual(["p2", "p3"]);
    });
    expect(folder.blobs.has(`einkaeufe/${EDEKA.file!.name}`)).toBe(false);
  });

  it("shows a note until the user says that the item is right", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /^Edeka.*1 Hinweis/ }));
    expect(screen.getByText("4 Positionen · 1 Hinweis")).toBeInTheDocument();
    expect(screen.getByText("Bio oder nicht?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stimmt: Bananen" }));
    expect(screen.queryByText("Bio oder nicht?")).not.toBeInTheDocument();
    expect(screen.getByText("4 Positionen")).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.purchases[1]?.items[2]).toMatchObject({ name: "Bananen", note: "" });
    });
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.queryByText(/Hinweis/)).not.toBeInTheDocument();
  });

  it("corrects an item with the X at its note", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /^Edeka.*1 Hinweis/ }));
    const wrong = screen.getByRole("button", { name: "Stimmt nicht: Bananen" });
    await user.click(wrong);
    const dialog = screen.getByRole("dialog", { name: "Position korrigieren" });
    expect(dialog).toHaveTextContent("Bio oder nicht? Auf dem Bon: BANANEN");
    expect(within(dialog).getByLabelText("Kategorie von Bananen")).toHaveFocus();
    // Without a save, the note stays.
    await user.click(within(dialog).getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByText("Bio oder nicht?")).toBeInTheDocument();

    await user.click(wrong);
    await user.clear(screen.getByLabelText("Betrag von Bananen"));
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("„Bananen“ hat keinen gültigen Betrag.")).toBeInTheDocument();
    expect(screen.getByLabelText("Betrag von Bananen")).toHaveFocus();
    await user.type(screen.getByLabelText("Betrag von Bananen"), "1,80");
    await user.selectOptions(screen.getByLabelText("Kategorie von Bananen"), "sweets");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("Bio oder nicht?")).not.toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.purchases[1]?.items[2]).toEqual({
        ...EDEKA.items[2],
        category: "sweets",
        note: "",
      });
    });
  });

  it("gets a photo for an item, but not for a discount", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /^Edeka.*09\.12\.2022/ }));
    expect(
      screen.queryByRole("button", { name: "Foto zu Rabatt auf Kohlrabi hinzufügen" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Foto zu Kohlrabi hinzufügen" }));
    await user.upload(
      screen.getByLabelText("Foto-Datei für Kohlrabi"),
      new File(["foto"], "k.jpg", { type: "image/jpeg" }),
    );
    expect(await screen.findByRole("img", { name: "Foto von Kohlrabi" })).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      const photo = data.purchases[1]?.items[1]?.photo ?? "";
      expect(folder.blobs.has(`einkaeufe/${photo}`)).toBe(true);
    });
  });

  it("goes with its photos, and a removed item with its photo", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const withPhotos = {
      ...EDEKA,
      items: EDEKA.items.map((item) =>
        item.id === "i1" || item.id === "i2" ? { ...item, photo: `foto-${item.id}.jpg` } : item,
      ),
    };
    const { user, folder } = await openApp({
      data: { purchases: [withPhotos] },
      files: { "foto-i1.jpg": new Blob(["1"]), "foto-i2.jpg": new Blob(["2"]) },
    });
    await user.click(screen.getByRole("button", { name: /^Edeka/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Kohlrabi entfernen" }));
    // The form stays open when the user wants to keep the photo.
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Eine Position mit Foto ist nicht mehr da. Speichern und das Foto löschen?",
    );
    expect(folder.blobs.has("einkaeufe/foto-i2.jpg")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.purchases[0]?.items.map((item) => item.photo)).toEqual([
        "foto-i1.jpg",
        null,
        null,
      ]);
    });
    expect(folder.blobs.has("einkaeufe/foto-i2.jpg")).toBe(false);
    expect(folder.blobs.has("einkaeufe/foto-i1.jpg")).toBe(true);

    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Einkauf bei Edeka vom Fr., 09.12.2022 löschen? Der Kassenbon und die Fotos werden auch gelöscht.",
    );
    await waitForSaved(folder, (data) => {
      expect(data.purchases).toEqual([]);
    });
    expect(folder.blobs.has("einkaeufe/foto-i1.jpg")).toBe(false);
  });

  it("warns when the items do not fit the receipt", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: "Jahr davor" }));
    await user.selectOptions(screen.getByLabelText("Laden"), "Lidl");
    await user.click(screen.getByRole("button", { name: /Lidl/ }));
    expect(screen.getByText(/Auf dem Bon stehen 5,00/)).toBeInTheDocument();
    expect(screen.getByText("1 Position")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("heading", { level: 2, name: "2021" })).toBeInTheDocument();
    // The store of the filter is gone: all stores show again.
    await user.click(screen.getByRole("button", { name: "Jahr danach" }));
    expect(screen.getByText(/2 Einkäufe/)).toBeInTheDocument();
  });
});
