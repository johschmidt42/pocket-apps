import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import { emptyDraft } from "./draft.ts";
import type { AiAnswer } from "./receipt-ai.ts";
import { BOOK, CAR, MONITOR, WORK } from "./test-data.ts";
import {
  DATA_FILE,
  dataOfThisYear,
  fakeObjectUrls,
  openApp,
  savedData,
  THIS_YEAR,
  waitForSaved,
} from "./test-app.tsx";
import { fileText } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "receipt",
  message: null,
  vendor: "Thalia",
  date: `${String(THIS_YEAR)}-03-15`,
  total: 52.98,
  title: "Fachbuch Go",
  items: [
    { text: "Fachbuch Go", amount: 49.99, category: "Fachliteratur", fits: true },
    { text: "Zahnbürste", amount: 2.99, category: "Sonstiges", fits: false },
  ],
};

const USAGE = { inputTokens: 3000, cachedTokens: 0, outputTokens: 100, costUsd: 0.014 };

/** A fake AI that gives the results in this order. */
function fakeAi(...results: AiResult<unknown>[]) {
  const ask = vi.fn();
  for (const result of results) ask.mockResolvedValueOnce(result);
  return ask;
}

function ok(data: unknown): AiResult<unknown> {
  return { kind: "ok", data, reply: { role: "assistant", text: "{}" }, usage: USAGE };
}

const pdf = () => new File(["%PDF-1.4"], "Rechnung.pdf", { type: "application/pdf" });

describe("a new receipt", () => {
  it("is typed by hand, with a check of the form, and opens after the save", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Neuer Beleg" })).toBeInTheDocument();
    expect(screen.getByText("Noch keine Positionen.", { exact: false })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("Gib dem Beleg einen Titel.")).toBeInTheDocument();
    const title = screen.getByLabelText("Titel");
    expect(title).toHaveFocus();
    expect(title).toHaveAttribute("aria-invalid", "true");

    await user.type(title, "USB-Kabel");
    expect(title).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText("Gib dem Beleg einen Titel.")).not.toBeInTheDocument();

    // Without lines, the focus goes to the button that adds one.
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("Hake mindestens eine Position an.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Position hinzufügen" })).toHaveFocus();

    // A line without an amount: the focus goes to its amount.
    await user.click(screen.getByRole("button", { name: "Position hinzufügen" }));
    await user.type(screen.getByLabelText("Text von Position 1"), "Kabel");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    const amount = screen.getByLabelText("Betrag von Kabel");
    expect(amount).toHaveFocus();
    expect(amount).toHaveAttribute("aria-invalid", "true");
    await user.click(screen.getByRole("button", { name: "Kabel entfernen" }));

    await user.type(screen.getByLabelText("Händler"), "Saturn");
    await user.type(screen.getByLabelText("Summe der ganzen Rechnung (optional)"), "9,99");
    await user.type(screen.getByLabelText("Notiz"), "Für den Laptop");
    await user.click(screen.getByRole("button", { name: "Position hinzufügen" }));
    await user.type(screen.getByLabelText("Text von Position 1"), "USB-Kabel");
    await user.type(screen.getByLabelText("Betrag von USB-Kabel"), "9,99");
    await user.selectOptions(screen.getByLabelText("Kategorie von USB-Kabel"), "Arbeitsmittel");
    expect(screen.getByText("Angehakt:").textContent.replace(/\s/g, " ")).toBe("Angehakt: 9,99 €");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("heading", { level: 2, name: "USB-Kabel" })).toBeInTheDocument();
    expect(screen.getByText("Für den Laptop")).toBeInTheDocument();
    expect(screen.getByText("von 9,99 € der ganzen Rechnung")).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.receipts[3]).toMatchObject({
        title: "USB-Kabel",
        vendor: "Saturn",
        invoiceTotalCents: 999,
        file: null,
        items: [{ text: "USB-Kabel", amountCents: 999, categoryId: "c1" }],
      });
    });

    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(screen.getByText("3 Belege")).toBeInTheDocument();
  });

  it("reads a PDF file with the AI, saves the checked lines and the file", async () => {
    fakeObjectUrls();
    const ask = fakeAi(ok(ANSWER));
    const { user, folder } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    expect(screen.getByText("Rechnung.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 KB")).toBeInTheDocument();

    // The AI reads the file at once.
    expect(await screen.findByRole("checkbox", { name: "Fachbuch Go übernehmen" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" })).not.toBeChecked();
    expect(screen.getByLabelText("Titel")).toHaveValue("Fachbuch Go");
    expect(screen.getByLabelText("Datum der Zahlung")).toHaveValue(`${String(THIS_YEAR)}-03-15`);
    expect(screen.getByText("KI bisher:")).toBeInTheDocument();
    const request = ask.mock.calls[0]?.[0] as Parameters<AskAi>[0];
    expect(request.messages[0]).toMatchObject({ role: "user", pdfs: [{ base64: "JVBERi0xLjQ=" }] });
    expect(request.instructions).toContain('"Werbungskosten"');

    // No line checked: the focus goes to the first check mark, and all check marks are red.
    await user.click(screen.getByRole("checkbox", { name: "Fachbuch Go übernehmen" }));
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    const book = screen.getByRole("checkbox", { name: "Fachbuch Go übernehmen" });
    expect(book).toHaveFocus();
    expect(screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await user.click(book);
    expect(book).toHaveAttribute("aria-invalid", "false");

    // Take the toothbrush, then not; remove it.
    await user.click(screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" }));
    expect(screen.getByText("Angehakt:").textContent.replace(/\s/g, " ")).toBe("Angehakt: 52,98 €");
    await user.click(screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" }));
    await user.click(screen.getByRole("button", { name: "Zahnbürste entfernen" }));
    expect(
      screen.queryByRole("checkbox", { name: "Zahnbürste übernehmen" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Fachbuch Go" }),
    ).toBeInTheDocument();
    expect(await screen.findByTitle("Beleg: Fachbuch Go")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Öffnen" })).toHaveAttribute("href", "blob:beleg");
    await waitForSaved(folder, (data) => {
      const saved = data.receipts[3];
      expect(saved?.items.map((item) => item.text)).toEqual(["Fachbuch Go"]);
      expect(saved?.file).toEqual({
        name: `${String(THIS_YEAR)}-03-15-thalia-fachbuch-go.pdf`,
        originalName: "Rechnung.pdf",
        type: "application/pdf",
      });
      expect(folder.blobs.has(`belege/${saved?.file?.name ?? ""}`)).toBe(true);
    });
  });

  it("asks the AI for a title of the checked lines, and adds up the cost", async () => {
    const ask = fakeAi(ok(ANSWER), ok({ title: "Fachbuch und Zahnbürste" }));
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    expect(screen.getByRole("button", { name: "Titel mit KI vorschlagen" })).toBeDisabled();
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    await user.click(await screen.findByRole("checkbox", { name: "Zahnbürste übernehmen" }));

    await user.click(screen.getByRole("button", { name: "Titel mit KI vorschlagen" }));
    expect(await screen.findByDisplayValue("Fachbuch und Zahnbürste")).toBeInTheDocument();
    const request = ask.mock.calls[1]?.[0] as Parameters<AskAi>[0];
    expect(request.messages).toEqual([
      { role: "user", text: "Händler: Thalia\nPositionen:\n- Fachbuch Go\n- Zahnbürste" },
    ]);
    expect(request.instructions).toContain('in the group "Werbungskosten"');
    // Two requests of 3,100 tokens each.
    expect(screen.getByText("6.200 Token")).toBeInTheDocument();
  });

  it("keeps the title when the AI gives none, fails or is canceled", async () => {
    const ask = vi
      .fn()
      .mockResolvedValueOnce(ok({ title: " " }))
      .mockResolvedValueOnce({ kind: "offline" })
      .mockImplementationOnce(
        ({ signal }: { signal?: AbortSignal }) =>
          new Promise<AiResult<unknown>>((resolve) => {
            signal?.addEventListener("abort", () => {
              resolve({ kind: "canceled" });
            });
          }),
      );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.type(screen.getByLabelText("Titel"), "Kabel");
    await user.click(screen.getByRole("button", { name: "Position hinzufügen" }));
    await user.type(screen.getByLabelText("Text von Position 1"), "USB-Kabel");
    const suggest = screen.getByRole("button", { name: "Titel mit KI vorschlagen" });

    await user.click(suggest);
    expect(await screen.findByText(/KI bisher/)).toBeInTheDocument();
    expect(screen.getByLabelText("Titel")).toHaveValue("Kabel");
    await user.click(suggest);
    expect(await screen.findByText(/Keine Verbindung zur KI/)).toBeInTheDocument();
    await user.click(suggest);
    expect(await screen.findByText("Die KI schlägt einen Titel vor …")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]!);
    expect(await screen.findByRole("button", { name: "Titel mit KI vorschlagen" })).toBeEnabled();
    expect(screen.getByLabelText("Titel")).toHaveValue("Kabel");
  });

  it("reads the file again only after a question", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const ask = fakeAi(ok(ANSWER), ok({ ...ANSWER, title: "Neu gelesen" }));
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    expect(await screen.findByText("Die KI hat den Beleg gelesen.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mit KI lesen" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Noch einmal lesen" }));
    expect(confirm).toHaveBeenCalledWith(
      "Die KI liest den Beleg noch einmal. Deine Änderungen an den Positionen gehen verloren.",
    );
    expect(ask).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Noch einmal lesen" }));
    expect(await screen.findByDisplayValue("Neu gelesen")).toBeInTheDocument();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("moves the lines to another group, and can drop the picked file", async () => {
    const ask = fakeAi(ok(ANSWER));
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    await screen.findByRole("checkbox", { name: "Fachbuch Go übernehmen" });

    await user.selectOptions(screen.getByLabelText("Gruppe"), "Auto");
    expect(screen.getByLabelText("Kategorie von Fachbuch Go")).toHaveValue("a1");

    await user.click(screen.getByRole("button", { name: "Rechnung.pdf abwählen" }));
    expect(screen.queryByText("Rechnung.pdf")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mit KI lesen" })).not.toBeInTheDocument();
    // The cost stays: the provider charges the request.
    expect(screen.getByText("KI bisher:")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("button", { name: "Gruppen" })).toBeInTheDocument();
  });

  it("reads a photo, and shows the failures of the AI and of the file", async () => {
    const ask = fakeAi(
      { kind: "rate-limit" },
      ok({ ...ANSWER, status: "no_receipt", message: "Das ist ein Foto einer Katze." }),
      ok({ ...ANSWER, status: "no_receipt", message: null }),
    );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(
      screen.getByLabelText("Beleg-Datei"),
      new File(["png"], "foto.png", { type: "image/png" }),
    );
    expect(await screen.findByText(/Zu viele Anfragen/)).toBeInTheDocument();
    const read = screen.getByRole("button", { name: "Mit KI lesen" });
    expect(ask.mock.calls[0]?.[0]).toMatchObject({
      messages: [{ images: [{ mediaType: "image/png" }] }],
    });
    await user.click(read);
    expect(await screen.findByText("Das ist ein Foto einer Katze.")).toBeInTheDocument();
    await user.click(read);
    expect(
      await screen.findByText("Die KI hat in der Datei keinen Beleg gefunden."),
    ).toBeInTheDocument();

    const upload = screen.getByLabelText("Beleg-Datei");
    // The file dialog of the system can offer all files.
    await userEvent
      .setup({ applyAccept: false })
      .upload(upload, new File(["x"], "notiz.txt", { type: "text/plain" }));
    expect(await screen.findByText("Die KI liest nur Fotos und PDF-Dateien.")).toBeInTheDocument();

    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "gross.pdf", {
      type: "application/pdf",
    });
    await user.upload(upload, big);
    expect(screen.getByText("10,0 MB")).toBeInTheDocument();
    expect(await screen.findByText(/Das PDF ist größer als 10 MB/)).toBeInTheDocument();

    await user.upload(upload, new File(["x"], "bild.heic", { type: "image/heic" }));
    expect(await screen.findByText(/Die KI liest nur Bilder/)).toBeInTheDocument();
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("cancels the AI with Abbrechen", async () => {
    const ask = vi.fn(
      ({ signal }: { signal?: AbortSignal }) =>
        new Promise<AiResult<unknown>>((resolve) => {
          signal?.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    expect(await screen.findByText("Die KI liest den Beleg …")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Speichern" })).toBeDisabled();

    // The first "Abbrechen" stops the AI, the second one leaves the form.
    await user.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]!);
    expect(await screen.findByRole("button", { name: "Mit KI lesen" })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a message when the file cannot be written", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    await user.type(screen.getByLabelText("Titel"), "Kabel");
    await user.click(screen.getByRole("button", { name: "Position hinzufügen" }));
    await user.type(screen.getByLabelText("Text von Position 1"), "Kabel");
    await user.type(screen.getByLabelText("Betrag von Kabel"), "5");
    folder.writeError = new Error("Kein Platz");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(
      await screen.findByText("Die Datei wurde nicht gespeichert: Kein Platz"),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Neuer Beleg" })).toBeInTheDocument();
  });

  it("keeps the form over a reload and asks for the file again", async () => {
    const draft = {
      ...emptyDraft(WORK, `${String(THIS_YEAR)}-01-02`),
      title: "Kurs",
      fileName: "Kurs.pdf",
    };
    window.history.replaceState({ subPage: true, scrollTop: 0, data: draft }, "", "/#neu");
    const { user } = await openAppOnPage();

    expect(screen.getByLabelText("Titel")).toHaveValue("Kurs");
    expect(
      screen.getByText("Die Datei „Kurs.pdf“ ist nach dem Neuladen weg. Wähle sie noch einmal."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(
      screen.getByText("Die Datei fehlt. Wähle sie noch einmal, oder speichere ohne Datei."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ohne Datei weiter" }));
    expect(screen.queryByText(/Neuladen weg/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Die Datei fehlt/)).not.toBeInTheDocument();
  });

  it("shows the setup of the AI without a key", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    expect(await screen.findByText(/Die KI liest deine Belege/)).toBeInTheDocument();
    // The header has the button too: an installed app has no link to the launcher.
    expect(
      within(screen.getByRole("banner")).getByRole("button", { name: "KI einrichten" }),
    ).toBeInTheDocument();
  });

  it("shows a broken file of the AI settings", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const folder = createMemoryFolder();
    folder.files.set(DATA_FILE, { text: fileText(dataOfThisYear()), lastModified: 1 });
    folder.files.set("ai/ai.json", { text: "{kaputt", lastModified: 1 });
    const user = userEvent.setup();
    render(<App folderHost={createMemoryFolderHost({ saved: folder })} />);
    await user.click(await screen.findByRole("button", { name: "Beleg hinzufügen" }));
    await user.upload(screen.getByLabelText("Beleg-Datei"), pdf());
    expect(await screen.findByText("Die Datei ist keine gültige JSON-Datei.")).toBeInTheDocument();
  });
});

/** Opens the app on the page of the hash, with the test data. */
async function openAppOnPage() {
  const folder = createMemoryFolder();
  folder.files.set(DATA_FILE, { text: fileText(dataOfThisYear()), lastModified: 1 });
  const user = userEvent.setup();
  const view = render(<App folderHost={createMemoryFolderHost({ saved: folder })} />);
  // Each page of the app has a heading of level 2.
  await screen.findAllByRole("heading", { level: 2 });
  return { user, folder, unmount: view.unmount };
}

describe("a saved receipt", () => {
  it("shows its lines and its PDF file, and opens the form to change it", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({
      files: { "beleg-r1.pdf": new Blob(["%PDF"]) },
    });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));

    expect(
      screen.getByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeInTheDocument();
    const facts = screen.getByRole("list", { name: "Angaben" });
    expect(facts).toHaveTextContent("Thalia");
    expect(facts).toHaveTextContent("Werbungskosten");
    expect(await screen.findByTitle("Beleg: Fachbuch TypeScript")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    expect(screen.getByRole("heading", { level: 2, name: "Beleg bearbeiten" })).toBeInTheDocument();
    expect(screen.getByText("Rechnung.pdf")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const title = screen.getByLabelText("Titel");
    await user.clear(title);
    await user.type(title, "Fachbuch TS");
    await user.upload(
      screen.getByLabelText("Beleg-Datei"),
      new File(["png"], "scan.png", { type: "image/png" }),
    );
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Fachbuch TS" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: "Beleg: Fachbuch TS" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Öffnen" })).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]).toMatchObject({
        id: "r1",
        title: "Fachbuch TS",
        file: {
          name: `${String(THIS_YEAR)}-03-15-thalia-fachbuch-ts.png`,
          originalName: "scan.png",
        },
      });
    });
    expect(folder.blobs.has(`belege/${String(THIS_YEAR)}-03-15-thalia-fachbuch-ts.png`)).toBe(true);
    expect(folder.blobs.has("belege/beleg-r1.pdf")).toBe(false);
  });

  it("shows the skipped lines folded, and takes one after a change", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    const fold = screen.getByRole("button", { name: "Nicht übernommen (1)" });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list", { name: "Nicht übernommen" })).not.toBeInTheDocument();
    await user.click(fold);
    const skipped = screen.getByRole("list", { name: "Nicht übernommen" });
    expect(skipped).toHaveTextContent("Zahnbürste");
    expect(skipped).toHaveTextContent("2,99 €");

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const brush = screen.getByRole("checkbox", { name: "Zahnbürste übernehmen" });
    expect(brush).not.toBeChecked();
    await user.click(brush);
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(
      await screen.findByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Nicht übernommen/ })).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Positionen" })).toHaveTextContent("Zahnbürste");
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]?.items.map((item) => item.text)).toEqual([
        "Fachbuch TypeScript",
        "Zahnbürste",
      ]);
      expect(data.receipts[0]?.skipped).toEqual([]);
    });
  });

  it("shows a skipped line without text and amount", async () => {
    const { user } = await openWith(
      {
        ...MONITOR,
        skipped: [{ id: "s9", text: "", amountCents: null, categoryId: "", photo: null }],
      },
      {},
    );
    await user.click(screen.getByRole("button", { name: /Monitor und Tastatur/ }));
    await user.click(screen.getByRole("button", { name: "Nicht übernommen (1)" }));
    const skipped = screen.getByRole("list", { name: "Nicht übernommen" });
    expect(skipped).toHaveTextContent("Ohne Text");
    expect(skipped).toHaveTextContent("–");
  });

  it("renames its file after a change of the title, and keeps the name when that fails", async () => {
    const { user, folder } = await openApp({
      files: { "beleg-r1.pdf": new Blob(["%PDF"]) },
    });
    const renamed = `${String(THIS_YEAR)}-03-15-thalia-typescript-buch.pdf`;
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const title = screen.getByRole("textbox", { name: "Titel" });
    await user.clear(title);
    await user.type(title, "TypeScript-Buch");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]?.file?.name).toBe(renamed);
    });
    expect(folder.blobs.has(`belege/${renamed}`)).toBe(true);
    expect(folder.blobs.has("belege/beleg-r1.pdf")).toBe(false);

    // A note only: the name stays. Then a new title, but the folder refuses the write.
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.type(screen.getByLabelText("Notiz"), "Notiz");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]).toMatchObject({ note: "Notiz", file: { name: renamed } });
    });
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.type(screen.getByRole("textbox", { name: "Titel" }), " 2");
    folder.writeError = new Error("Kein Zugriff");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "TypeScript-Buch 2" }),
    ).toBeInTheDocument();
    folder.writeError = null;
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]).toMatchObject({
        title: "TypeScript-Buch 2",
        file: { name: renamed },
      });
    });
  });

  it("keeps the name of a file that is gone", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.type(screen.getByRole("textbox", { name: "Titel" }), " 2");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.receipts[0]).toMatchObject({
        title: "Fachbuch TypeScript 2",
        file: { name: "beleg-r1.pdf" },
      });
    });
  });

  it("is deleted with its file after a question", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    fakeObjectUrls();
    const { user, folder } = await openApp({
      files: { "beleg-r1.pdf": new Blob(["%PDF"]) },
    });
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));

    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(
      screen.getByRole("heading", { level: 2, name: "Fachbuch TypeScript" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(
      "Beleg „Fachbuch TypeScript“ löschen? Die Datei wird auch gelöscht.",
    );
    expect(screen.getByText("1 Beleg")).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.receipts.map((receipt) => receipt.id)).toEqual(["r2", "r3"]);
    });
    expect(folder.blobs.has("belege/beleg-r1.pdf")).toBe(false);
  });

  it("shows a file that is gone, and a file that does not load", async () => {
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    expect(
      await screen.findByText("Die Datei „beleg-r1.pdf“ ist nicht mehr im App-Ordner."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Zurück" }));
    folder.readBlob = () => Promise.reject(new Error("offline"));
    await user.click(screen.getByRole("button", { name: "Jahr davor" }));
    await user.click(screen.getByRole("button", { name: /Fachbuch React/ }));
    expect(
      await screen.findByText("Die Datei lädt nicht. Prüfe die Verbindung."),
    ).toBeInTheDocument();
  });

  it("warns when the lines are more than the whole invoice", async () => {
    const { user } = await openWith({ ...BOOK, invoiceTotalCents: 1000, file: null }, {});
    await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
    expect(
      screen.getByText("Mehr als die ganze Rechnung von 10,00 €. Prüfe die Beträge."),
    ).toBeInTheDocument();
  });

  it("finds the type of a file without its type", async () => {
    fakeObjectUrls();
    const withoutType = (name: string) => ({ ...BOOK, file: { name, originalName: "", type: "" } });
    const shown = {
      img: () => screen.getByRole("img", { name: "Beleg: Fachbuch TypeScript" }),
      iframe: () => screen.getByTitle("Beleg: Fachbuch TypeScript"),
      link: () => screen.getByText("beleg-r1.bin"),
    };
    for (const [name, kind] of [
      ["beleg-r1.jpg", "img"],
      ["beleg-r1.png", "img"],
      ["beleg-r1.pdf", "iframe"],
      ["beleg-r1.bin", "link"],
    ] as const) {
      const { user, unmount } = await openWith(withoutType(name), { [name]: new Blob(["x"]) });
      await user.click(screen.getByRole("button", { name: /Fachbuch TypeScript/ }));
      await screen.findByRole("link", { name: "Öffnen" });
      expect(shown[kind]()).toBeInTheDocument();
      unmount();
      window.history.replaceState(null, "", window.location.pathname);
    }
  });

  it("shows the main page for an unknown receipt", async () => {
    window.history.replaceState({ subPage: true, scrollTop: 0 }, "", "/#bearbeiten-nope");
    const first = await openAppOnPage();
    expect(screen.getByRole("button", { name: "Gruppen" })).toBeInTheDocument();
    first.unmount();
    window.history.replaceState({ subPage: true, scrollTop: 0 }, "", "/#nope");
    await openAppOnPage();
    expect(screen.getByRole("button", { name: "Gruppen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: String(THIS_YEAR) })).toBeInTheDocument();
  });

  it("opens the form of a receipt from the hash, with its saved data", async () => {
    window.history.replaceState({ subPage: true, scrollTop: 0 }, "", "/#bearbeiten-r2");
    const { user, folder } = await openAppOnPage();
    expect(screen.getByLabelText("Titel")).toHaveValue("Monitor und Tastatur");
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText("Gruppe"), "Auto");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByRole("list", { name: "Angaben" })).toHaveTextContent("Auto");
    await waitForSaved(folder, (data) => {
      expect(data.receipts[1]?.groupId).toBe(CAR.id);
    });
    act(() => {
      window.history.back();
    });
    expect(await screen.findByRole("radio", { name: "Auto", checked: true })).toBeInTheDocument();
    expect(savedData(folder).receipts[1]?.items[0]?.categoryId).toBe("a1");
    expect(MONITOR.groupId).toBe("g1");
  });
});

async function openWith(receipt: typeof BOOK, files: Record<string, Blob>) {
  const folder = createMemoryFolder();
  folder.files.set(DATA_FILE, {
    text: fileText(dataOfThisYear({ groups: [WORK], receipts: [receipt] })),
    lastModified: 1,
  });
  for (const [name, blob] of Object.entries(files)) folder.blobs.set(`belege/${name}`, blob);
  const user = userEvent.setup();
  const view = render(<App folderHost={createMemoryFolderHost({ saved: folder })} />);
  await screen.findByRole("button", { name: "Gruppen" });
  return { user, unmount: view.unmount };
}
