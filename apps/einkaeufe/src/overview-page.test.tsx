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
    await user.click(screen.getByRole("button", { name: "Passt: Bananen" }));
    expect(screen.queryByText("Bio oder nicht?")).not.toBeInTheDocument();
    expect(screen.getByText("4 Positionen")).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.purchases[1]?.items[2]).toMatchObject({ name: "Bananen", note: "" });
    });
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.queryByText(/Hinweis/)).not.toBeInTheDocument();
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
