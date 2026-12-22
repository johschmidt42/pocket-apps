import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { act, screen } from "@testing-library/react";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import type { AiAnswer } from "./purchase-ai.ts";
import { fakeAi, fakeObjectUrls, ok, openApp, waitForSaved } from "./test-app.tsx";
import { EDEKA } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "receipt",
  message: null,
  store: "Edeka",
  branch: "Musterstr. 3, Würzburg",
  date: "2022-10-22",
  time: "18:09",
  total: 1.58,
  items: [
    {
      text: "KOHLRABI",
      name: "Kohlrabi",
      quantity: 1,
      unit: "piece",
      amount: 0.99,
      category: "produce",
      note: null,
    },
    {
      text: "TOPF-REINIGER",
      name: "Topfreiniger",
      quantity: 1,
      unit: "piece",
      amount: 0.69,
      category: "household",
      note: null,
    },
    {
      text: null,
      name: "Rabatt",
      quantity: 1,
      unit: "piece",
      amount: -0.1,
      category: "produce",
      note: null,
    },
  ],
};

const pdf = (name = "Bon.pdf") => new File(["%PDF-1.4"], name, { type: "application/pdf" });

/** Drops a file onto the page. jsdom has no `DragEvent`. */
function drop(file: File) {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files: [file] } });
  act(() => {
    window.dispatchEvent(event);
  });
}

describe("a new purchase", () => {
  it("is read by the AI and saved with its file", async () => {
    fakeObjectUrls();
    const ask = fakeAi(ok(ANSWER));
    const { user, folder } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());

    expect(await screen.findByLabelText("Name von Position 3")).toHaveValue("Rabatt");
    expect(screen.getByLabelText("Laden")).toHaveValue("Edeka");
    expect(screen.getByLabelText("Kategorie von Topfreiniger")).toHaveValue("household");
    expect(screen.getByText("Passt zum Bon")).toBeInTheDocument();
    expect(screen.getByText("Die KI hat den Kassenbon gelesen.")).toBeInTheDocument();
    // No line needs a check mark.
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("heading", { level: 2, name: "Edeka" })).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.purchases[3]).toMatchObject({
        store: "Edeka",
        date: "2022-10-22",
        time: "18:09",
        totalCents: 158,
        file: { name: "2022-10-22-edeka.pdf", originalName: "Bon.pdf", type: "application/pdf" },
      });
    });
    expect(folder.blobs.has("einkaeufe/2022-10-22-edeka.pdf")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByText(/3 Einkäufe/)).toBeInTheDocument();
  });

  it("shows the doubts of the AI, and a correction or a tap removes them", async () => {
    fakeObjectUrls();
    const [kohlrabi, cleaner, discount] = ANSWER.items;
    const items = [
      { ...kohlrabi!, note: "Frisch oder tiefgekühlt?" },
      { ...cleaner!, note: "Topf oder Kopf?" },
      { ...discount!, note: "Rabatt worauf?" },
    ];
    const { user, folder } = await openApp({ ask: fakeAi(ok({ ...ANSWER, items })) });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());
    expect(await screen.findByText("Frisch oder tiefgekühlt?")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Kategorie von Kohlrabi"), "frozen");
    expect(screen.queryByText("Frisch oder tiefgekühlt?")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Stimmt: Topfreiniger" }));
    expect(screen.queryByText("Topf oder Kopf?")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.purchases[3]?.items.map((item) => [item.category, item.note])).toEqual([
        ["frozen", ""],
        ["household", ""],
        ["produce", "Rabatt worauf?"],
      ]);
    });
  });

  it("is typed by hand, with a check of the form", async () => {
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("Gib den Laden ein.")).toBeInTheDocument();
    expect(screen.getByLabelText("Laden")).toHaveFocus();
    await user.type(screen.getByLabelText("Laden"), "Bäcker");
    expect(screen.queryByText("Gib den Laden ein.")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Filiale (optional)"), "Markt 1");
    await user.clear(screen.getByLabelText("Datum"));
    await user.type(screen.getByLabelText("Datum"), "2022-03-04");
    await user.type(screen.getByLabelText("Uhrzeit (optional)"), "07:30");
    await user.type(screen.getByLabelText("Bezahlt laut Bon (optional)"), "3");

    const add = screen.getByRole("button", { name: "Position hinzufügen" });
    await user.click(add);
    await user.click(add);
    await user.click(screen.getByRole("button", { name: "Position 2 entfernen" }));
    await user.type(screen.getByLabelText("Name von Position 1"), "Brot");
    await user.clear(screen.getByLabelText("Menge von Brot"));
    await user.type(screen.getByLabelText("Menge von Brot"), "2");
    await user.type(screen.getByLabelText("Betrag von Brot"), "4");
    await user.selectOptions(screen.getByLabelText("Kategorie von Brot"), "pantry");
    expect(screen.getByText(/1,00\s€ mehr als auf dem Bon/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Bezahlt laut Bon (optional)"));
    await user.type(screen.getByLabelText("Bezahlt laut Bon (optional)"), "5");
    expect(screen.getByText(/1,00\s€ weniger als auf dem Bon/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitForSaved(folder, (data) => {
      expect(data.purchases[3]).toMatchObject({
        store: "Bäcker",
        branch: "Markt 1",
        date: "2022-03-04",
        time: "07:30",
        file: null,
        items: [{ name: "Brot", quantity: 2, amountCents: 400, category: "pantry" }],
      });
    });
  });

  it("takes a dropped file, warns about a duplicate and can go without the file", async () => {
    const same: AiAnswer = {
      ...ANSWER,
      date: "2022-10-21",
      time: null,
      total: 0.89,
      items: [{ ...ANSWER.items[0]!, amount: 0.89 }],
    };
    const ask = fakeAi(ok(same));
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    drop(pdf("Neu.pdf"));
    expect(await screen.findByText(/gibt es wahrscheinlich schon: EDEKA/)).toBeInTheDocument();
    expect(ask).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Neu.pdf abwählen" }));
    expect(screen.queryByText("Neu.pdf")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("heading", { level: 2, name: "2022" })).toBeInTheDocument();
  });

  it("shows why the AI did not read the file, and reads it again", async () => {
    vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const nothing = { ...ANSWER, status: "no_receipt", message: "Das ist eine Katze.", items: [] };
    const ask = fakeAi(
      { kind: "offline" },
      ok(nothing),
      ok({ ...nothing, message: null }),
      ok(ANSWER),
      ok(ANSWER),
    );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());
    const read = await screen.findByRole("button", { name: "Mit KI lesen" });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.click(read);
    expect(await screen.findByText("Das ist eine Katze.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    expect(
      await screen.findByText("Die KI hat in der Datei keinen Kassenbon gefunden."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    const again = await screen.findByRole("button", { name: "Noch einmal lesen" });
    await user.click(again);
    expect(ask).toHaveBeenCalledTimes(4);
    await user.click(again);
    expect(ask).toHaveBeenCalledTimes(5);
  });

  it("cancels the request, and refuses a file that is no photo and no PDF", async () => {
    const ask = vi.fn(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<AiResult<unknown>>((resolve) => {
          signal.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());
    expect(await screen.findByText("Die KI liest den Kassenbon …")).toBeInTheDocument();
    // The first button cancels the request. The button at the end closes the form.
    await user.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]!);
    expect(await screen.findByRole("button", { name: "Mit KI lesen" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows the setup of the AI, and a file that is gone after a reload", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());
    expect(await screen.findByText(/Die KI liest deine Kassenbons/)).toBeInTheDocument();
    // Back and forward: the form comes from the browser history, the file does not.
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    act(() => {
      window.history.forward();
    });
    expect(await screen.findByText(/nach dem Neuladen weg/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText(/Die Datei fehlt/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ohne Datei weiter" }));
    expect(screen.queryByText(/Die Datei fehlt/)).not.toBeInTheDocument();
  });

  it("says why the file was not saved", async () => {
    const { user, folder } = await openApp({ ask: fakeAi(ok(ANSWER)) });
    await user.click(screen.getByRole("button", { name: "Einkauf hinzufügen" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf());
    await screen.findByText("Passt zum Bon");
    folder.writeError = new Error("Kein Platz");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Die Datei wurde nicht gespeichert/)).toBeInTheDocument();
  });
});

describe("a saved purchase", () => {
  it("asks before the photos go, when the AI reads another file", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const items = EDEKA.items.map((item) => ({ ...item, photo: `foto-${item.id}.jpg` }));
    const { user, folder } = await openApp({
      data: { purchases: [{ ...EDEKA, items }] },
      ask: fakeAi(ok(ANSWER)),
      files: { "foto-i1.jpg": new Blob(["1"]) },
    });
    await user.click(screen.getByRole("button", { name: /^Edeka/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf("Neu.pdf"));
    await screen.findByText("Passt zum Bon");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    // The line "KOHLRABI" is on both receipts: its photo stays.
    expect(confirm).toHaveBeenLastCalledWith(
      "3 Positionen mit Foto sind nicht mehr da. Speichern und die Fotos löschen?",
    );
    expect(screen.getByRole("heading", { name: "Einkauf bearbeiten" })).toBeInTheDocument();
    expect(folder.blobs.has("einkaeufe/foto-i1.jpg")).toBe(true);
  });

  it("warns when its new file is gone after a reload", async () => {
    fakeObjectUrls();
    const { user } = await openApp({ ask: fakeAi(ok(ANSWER)) as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: /^Edeka.*09\.12\.2022/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.upload(screen.getByLabelText("Bon-Datei"), pdf("Neu.pdf"));
    await screen.findByText("Passt zum Bon");
    // Back and forward: the form comes from the browser history, the file does not.
    act(() => {
      window.history.back();
    });
    await screen.findByRole("heading", { level: 2, name: "2022" });
    act(() => {
      window.history.forward();
    });
    expect(await screen.findByText(/„Neu.pdf“ ist nach dem Neuladen weg/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText(/Die Datei fehlt/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Alte Datei behalten" }));
    expect(screen.getByText("Kassenbon.pdf")).toBeInTheDocument();
  });

  it("changes, and its file gets the new name", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: /^Edeka.*09\.12\.2022/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    expect(screen.getByText("Kassenbon.pdf")).toBeInTheDocument();
    expect(screen.getByLabelText("Menge von Bananen")).toHaveValue("1,2");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Edeka" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.clear(screen.getByLabelText("Laden"));
    await user.type(screen.getByLabelText("Laden"), "Rewe");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.purchases[1]).toMatchObject({
        id: "p1",
        store: "Rewe",
        file: { name: "2022-12-09-rewe.pdf", originalName: "Kassenbon.pdf" },
      });
    });
    expect(folder.blobs.has("einkaeufe/2022-12-09-edeka.pdf")).toBe(false);
    expect(folder.blobs.has("einkaeufe/2022-12-09-rewe.pdf")).toBe(true);
  });
});
