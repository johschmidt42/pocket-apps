import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AiAnswer } from "./statement-ai.ts";
import { fakeAi, fakeObjectUrls, ok, openApp, waitForSaved } from "./test-app.tsx";
import { JANUARY, SAVINGS } from "./test-data.ts";

const FEBRUARY: AiAnswer["statements"][number] = {
  bank: "DKB",
  kind: "savings",
  name: "Tagesgeld",
  number: "DE02 1203 0000 0000 2020 51",
  label: "2/2024",
  from: "2024-02-01",
  to: "2024-02-29",
  opening: 2700,
  closing: 3000,
  bookings: [
    { date: "2024-02-10", amount: 300, party: "Erika", purpose: "Rest", type: null, page: 1 },
  ],
  holdings: [],
};

const ANSWER: AiAnswer = { status: "statement", message: null, statements: [FEBRUARY] };

/** A second account in the same file: new to the app. */
const CARD: AiAnswer["statements"][number] = {
  ...FEBRUARY,
  ...{ kind: "card", name: "Visa", number: "4111********1111", opening: 0, closing: -20 },
  bookings: [
    { date: "2024-02-11", amount: -20, party: "Kino", purpose: null, type: null, page: 2 },
  ],
};

const FILE_LABEL = "Auszug-Datei";
const OLD_FILE = "auszuege/2024-01-31-dkb-tagesgeld-2051.pdf";

const pdf = (name = "Neu.pdf") => new File(["%PDF-1.4"], name, { type: "application/pdf" });

/** The text of the page with normal spaces. */
const mainText = () => screen.getByRole("main").textContent.replaceAll("\u00a0", " ");

/** Drops a file onto the page. jsdom has no `DragEvent`. */
function drop(file: File) {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files: [file] } });
  act(() => {
    window.dispatchEvent(event);
  });
}

const savingsButton = () => screen.getByRole("button", { name: /DKB.*Tagesgeld/ });

describe("the main page", () => {
  it("invites to add the first statement", async () => {
    await openApp({ data: { accounts: [], statements: [] } });
    expect(screen.getByRole("heading", { name: "Noch keine Auszüge" })).toBeInTheDocument();
  });

  it("shows the accounts and the depots with their newest balance", async () => {
    await openApp();
    expect(mainText()).toContain("Zusammen4.210,00 €");
    expect(mainText()).toContain("Konten3.005,00 €");
    const accounts = within(screen.getByRole("list", { name: "Konten" }));
    expect(accounts.getByRole("button")).toHaveTextContent(/Stand 31\.03\.2024 · 2 Auszüge1 Lücke/);
    const depots = within(screen.getByRole("list", { name: "Depots" }));
    expect(depots.getByRole("button")).toHaveTextContent(/ING.*1\.205,00/);
  });
});

describe("an account", () => {
  it("shows its statements, a gap and a wrong sum", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      ...{ x: 0, y: 0, top: 0, left: 0, right: 640, bottom: 400, width: 640, height: 400 },
      toJSON: () => ({}),
    });
    const { user } = await openApp();
    await user.click(savingsButton());
    expect(screen.getByRole("heading", { level: 2, name: "DKB Tagesgeld" })).toBeInTheDocument();
    expect(screen.getByText("DE02 1203 0000 0000 2020 51")).toBeInTheDocument();
    expect(mainText()).toContain("01.01. – 31.03.20242 Auszüge1 Lücke");
    expect(mainText()).toContain("Eingang+2.504,00 €Ausgang-800,00 €");
    const [march, january] = within(
      screen.getByRole("list", { name: "Auszüge 2024" }),
    ).getAllByRole("listitem");
    expect(march).toHaveTextContent(/Summe passt nicht/);
    expect(march).toHaveTextContent(/zwischen 31\.01\.2024 und 01\.03\.2024/);
    expect(january).toHaveTextContent(/Endstand 2\.700,00.*\+2\.500,00.*-800,00/);
  });

  it("finds bookings of all statements and opens the statement", async () => {
    fakeObjectUrls();
    const { user } = await openApp();
    await user.click(savingsButton());
    const search = screen.getByLabelText("Buchungen suchen");
    await user.type(search, "strom");
    expect(mainText()).toContain("Keine Buchung passt zu „strom“.");
    await user.clear(search);
    await user.type(search, "2024");
    const results = within(screen.getByRole("list", { name: "Gefundene Buchungen" }));
    expect(results.getAllByRole("listitem")).toHaveLength(3);
    expect(mainText()).toContain("3 Buchungen+2.504,00 €-800,00 €");
    await user.click(results.getByRole("button", { name: /Hausverwaltung/ }));
    expect(mainText()).toContain(
      "Eingang+2.500,00 €Ausgang-800,00 €Anfangsstand 1.000,00 €Endstand 2.700,00 €",
    );
    // Only what came in, only what went out.
    const bookings = within(screen.getByRole("list", { name: "Buchungen" }));
    await user.click(screen.getByRole("radio", { name: "Eingang" }));
    expect(bookings.getByRole("listitem")).toHaveTextContent(/Beispiel GmbH/);
    const out = screen.getByRole("radio", { name: "Ausgang" });
    await user.click(out);
    await user.click(out);
    expect(bookings.getByRole("listitem")).toHaveTextContent(/Hausverwaltung/);
    await user.click(screen.getByRole("button", { name: "Zurück zum Konto" }));
    expect(screen.getByRole("heading", { level: 2, name: "DKB Tagesgeld" })).toBeInTheDocument();
  });

  it("shows only the newest 200 results", async () => {
    const bookings = Array.from({ length: 201 }, (_, index) => ({
      ...JANUARY.bookings[0]!,
      id: `b${String(index)}`,
    }));
    const { user } = await openApp({
      data: { accounts: [SAVINGS], statements: [{ ...JANUARY, bookings }] },
    });
    await user.click(savingsButton());
    await user.type(screen.getByLabelText("Buchungen suchen"), "miete");
    expect(screen.getByText(/201 Buchungen, die neuesten 200/)).toBeInTheDocument();
  });

  it("opens the form with this account, and gets the user back", async () => {
    const { user } = await openApp({ ask: fakeAi() });
    await user.click(savingsButton());
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    expect(screen.getByLabelText("Konto oder Depot")).toHaveValue("a1");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("heading", { name: "DKB Tagesgeld" })).toBeInTheDocument();
  });

  it("gets a new name", async () => {
    const { user, folder } = await openApp();
    await user.click(savingsButton());
    const rename = screen.getByRole("button", { name: "Konto umbenennen" });
    await user.click(rename);
    await user.keyboard("{Escape}");
    await user.click(rename);
    await user.clear(screen.getByLabelText("Name des Kontos"));
    await user.type(screen.getByLabelText("Name des Kontos"), "Notgroschen{Enter}");
    expect(screen.getByRole("heading", { name: "DKB Notgroschen" })).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.accounts[0]?.name).toBe("Notgroschen");
    });
  });
});

describe("a statement", () => {
  it("of a depot shows the securities", async () => {
    fakeObjectUrls();
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: /ING/ }));
    expect(screen.queryByLabelText("Buchungen suchen")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /31\.12\.2023/ }));
    expect(mainText()).toContain("10 Anteile zu 100,50 €");
    expect(mainText()).toContain("Beispiel AG1 Anteil");
    expect(screen.getByText(/ergeben den Depotwert/)).toBeInTheDocument();
  });

  it("gets notes: for itself and for a booking", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp();
    await user.click(savingsButton());
    await user.click(screen.getByRole("button", { name: /01\.01\..*31\.01\.|Januar 2024/ }));
    await user.click(screen.getByRole("button", { name: "Notiz hinzufügen" }));
    await user.type(screen.getByLabelText("Deine Notiz"), " Umzug ");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await user.click(
      screen.getByRole("button", { name: "Notiz hinzufügen: Hausverwaltung Muster, 15.01.2024" }),
    );
    await user.type(screen.getByLabelText("Deine Notiz"), "zu viel");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, ({ statements: [first] }) => {
      expect([first?.note, first?.bookings[0]?.note]).toEqual(["Umzug", "zu viel"]);
    });
    // The lists show the notes.
    await user.click(screen.getByRole("button", { name: "Zurück zum Konto" }));
    expect(screen.getByRole("list", { name: "Auszüge 2024" })).toHaveTextContent("Notiz: Umzug");
    await user.type(screen.getByLabelText("Buchungen suchen"), "zu viel");
    const found = screen.getByRole("list", { name: "Gefundene Buchungen" });
    expect(found).toHaveTextContent("Notiz: zu viel");
    await user.click(within(found).getByRole("button"));
    await user.click(screen.getByRole("button", { name: "Notiz ändern: zu viel" }));
    await user.click(screen.getByRole("button", { name: "Notiz löschen" }));
    expect(screen.queryByText("zu viel")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notiz ändern: Umzug" })).toBeInTheDocument();
  });

  it("without content says so", async () => {
    const { accountId, id } = JANUARY;
    const empty = { ...JANUARY, bookings: [], openingCents: null, file: null };
    const depot = { ...SAVINGS, id: "d", kind: "depot" as const, name: "Leer" };
    const { user } = await openApp({
      data: {
        accounts: [SAVINGS, depot],
        statements: [
          { ...empty, id, accountId },
          { ...empty, id: "e", accountId: "d", closingCents: 5 },
        ],
      },
    });
    await user.click(savingsButton());
    expect(screen.getByText("In diesen Auszügen gibt es keine Buchung.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Januar 2024/ }));
    expect(screen.getByText(/gab es keine Buchung/)).toBeInTheDocument();
    expect(screen.getByText(/kann die App die Summe nicht prüfen/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Zurück zum Konto" }));
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    await user.click(await screen.findByRole("button", { name: /Leer/ }));
    await user.click(screen.getByRole("button", { name: /Januar 2024/ }));
    expect(screen.getByText("Das Depot war leer.")).toBeInTheDocument();
    expect(screen.getByText(/ergeben nicht den Depotwert/)).toBeInTheDocument();
  });

  it("is deleted; a file that another statement uses stays", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, folder } = await openApp();
    await user.click(savingsButton());
    await user.click(screen.getByRole("button", { name: /Januar 2024/ }));
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenCalledWith("Auszug „DKB Tagesgeld, Januar 2024“ löschen?");
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("heading", { level: 2, name: "DKB Tagesgeld" })).toBeInTheDocument();
    expect(folder.blobs.has(OLD_FILE)).toBe(true);

    // The last statement of the depot: the depot goes too, and now its file.
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    await user.click(await screen.findByRole("button", { name: /ING/ }));
    await user.click(screen.getByRole("button", { name: /31\.12\.2023/ }));
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenLastCalledWith(expect.stringContaining("Die Datei wird auch"));
    expect(await screen.findByRole("heading", { name: "Übersicht" })).toBeInTheDocument();
    await waitForSaved(folder, (data) => {
      expect(data.accounts).toHaveLength(1);
    });
    expect(folder.blobs.size).toBe(0);
  });
});

describe("the form", () => {
  it("is filled by the AI, and two accounts share one file", async () => {
    fakeObjectUrls();
    const both = { ...ANSWER, statements: [FEBRUARY, CARD, FEBRUARY] };
    const { user, folder } = await openApp({ ask: fakeAi(ok(both)) });
    drop(pdf());
    const third = within(await screen.findByRole("group", { name: "Auszug 3 von 3" }));
    expect(screen.getByText(/hat den Auszug gelesen/)).toBeInTheDocument();
    expect(screen.getByText(/auch dein Name, deine Adresse/)).toBeInTheDocument();
    await user.click(third.getByRole("button", { name: "Weglassen" }));
    const card = within(screen.getByRole("group", { name: "Auszug 2 von 2" }));
    expect(card.getByLabelText("Name")).toHaveValue("Visa");
    expect(screen.getAllByText(/ergeben den Endstand/)).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByText("Erika")).toBeInTheDocument();
    const name = "2024-02-29-dkb-tagesgeld-2051.pdf";
    await waitForSaved(folder, (data) => {
      expect(data.accounts[2]).toMatchObject({ kind: "card", name: "Visa" });
      expect(data.statements.slice(3)).toMatchObject([
        { accountId: "a1", closingCents: 300_000, file: { name, originalName: name } },
        { accountId: data.accounts[2]?.id, closingCents: -2000, file: { name } },
      ]);
    });
    expect(folder.blobs.has(`auszuege/${name}`)).toBe(true);
  });

  it("is typed by hand, and shows the row with the problem", async () => {
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("Gib die Bank ein.")).toBeInTheDocument();
    expect(screen.getByLabelText("Bank")).toHaveFocus();
    await user.type(screen.getByLabelText("Bank"), "Volkswagen Bank");
    expect(screen.queryByText("Gib die Bank ein.")).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Art des Kontos"), "Festgeld");
    await user.type(screen.getByLabelText("Name"), "Festgeld");
    await user.type(screen.getByLabelText("Bis"), "2025-12-31");
    await user.type(screen.getByLabelText("Anfangsstand"), "100");
    await user.type(screen.getByLabelText("Endstand"), "90");
    expect(screen.getByText(/Der Unterschied ist 10,00/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Buchung hinzufügen" }));
    await user.type(screen.getByLabelText("Betrag (Ausgang mit Minus)"), "-10");
    await user.click(screen.getByRole("button", { name: /Neue Buchung/ }));
    expect(screen.queryByLabelText("Buchungstag")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByLabelText("Buchungstag")).toHaveFocus();
    await user.type(screen.getByLabelText("Buchungstag"), "2025-06-01");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.statements[3]).toMatchObject({ closingCents: 9000, file: null });
    });
  });

  it("takes a security of a known depot, and removes a row", async () => {
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    const account = screen.getByLabelText("Konto oder Depot");
    await user.selectOptions(account, "a2");
    await user.selectOptions(account, "Neues Konto");
    expect(screen.getByLabelText("Depotnummer (optional)")).toHaveValue("7001234567");
    await user.selectOptions(account, "a2");
    await user.type(screen.getByLabelText("Stand am"), "2023-12-31");
    await user.type(screen.getByLabelText("Depotwert"), "20");
    await user.click(screen.getByRole("button", { name: "Wertpapier hinzufügen" }));
    await user.click(screen.getByRole("button", { name: "Entfernen" }));
    await user.click(screen.getByRole("button", { name: "Wertpapier hinzufügen" }));
    await user.type(screen.getByLabelText("Wertpapier"), "ETF");
    await user.type(screen.getByLabelText("Anteile"), "2");
    await user.type(screen.getByLabelText("Wert"), "20");
    expect(screen.getByText(/gibt es wahrscheinlich schon/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.statements[3]?.holdings).toMatchObject([{ name: "ETF", valueCents: 2000 }]);
    });
  });

  it("shows why the AI did not read the file, and reads it again", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const nothing = { status: "no_statement", message: "Das ist ein Kassenbon.", statements: [] };
    const ask = fakeAi(
      { kind: "offline" },
      ok(nothing),
      ok({ ...nothing, message: null }),
      ok(ANSWER),
      ok(ANSWER),
    );
    const { user } = await openApp({ ask });
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    await user.upload(screen.getByLabelText(FILE_LABEL), pdf());
    await user.click(await screen.findByRole("button", { name: "Mit KI lesen" }));
    expect(await screen.findByText("Das ist ein Kassenbon.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    expect(await screen.findByText(/keinen Auszug gefunden/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    await user.click(await screen.findByRole("button", { name: "Noch einmal lesen" }));
    expect(ask).toHaveBeenCalledTimes(5);
    await user.click(screen.getByRole("button", { name: "Neu.pdf abwählen" }));
    expect(screen.queryByText("Neu.pdf")).not.toBeInTheDocument();
  });

  it("cancels the request of the AI", async () => {
    const ask = vi.fn(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<AiResult<unknown>>((resolve) => {
          signal.addEventListener("abort", () => {
            resolve({ kind: "canceled" });
          });
        }),
    );
    const { user } = await openApp({ ask: ask as unknown as AskAi });
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    drop(pdf());
    expect(await screen.findByText("Die KI liest den Auszug …")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]!);
    expect(await screen.findByRole("button", { name: "Mit KI lesen" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says that its file is gone after a reload", async () => {
    const { user } = await openApp({ ask: fakeAi(ok(ANSWER)) });
    await user.click(screen.getByRole("button", { name: "Auszug hinzufügen" }));
    await user.upload(screen.getByLabelText(FILE_LABEL), pdf());
    await screen.findByText(/hat den Auszug gelesen/);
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
    drop(pdf());
    await screen.findByText(/hat den Auszug gelesen/);
    folder.writeError = new Error("Kein Platz");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Die Datei wurde nicht gespeichert/)).toBeInTheDocument();
  });

  it("changes a saved statement; the shared file stays for the other one", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({
      ask: fakeAi(ok({ ...ANSWER, statements: [CARD, CARD] }), ok(ANSWER)),
    });
    await user.click(savingsButton());
    await user.click(screen.getByRole("button", { name: /Januar 2024/ }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.clear(screen.getByLabelText("Bis"));
    await user.type(screen.getByLabelText("Bis"), "2024-01-30");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.statements[0]).toMatchObject({ to: "2024-01-30", file: JANUARY.file });
    });

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.upload(screen.getByLabelText(FILE_LABEL), pdf());
    expect(await screen.findByText(/kein Auszug von diesem Konto/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    await screen.findByText(/hat den Auszug gelesen/);
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    const name = "2024-02-29-dkb-tagesgeld-2051.pdf";
    await waitForSaved(folder, (data) => {
      expect(data.statements).toMatchObject([
        { id: "s1", to: "2024-02-29", file: { name } },
        { id: "s2", file: null },
        { id: "s3", file: JANUARY.file },
      ]);
    });
    expect([...folder.blobs.keys()]).toEqual([OLD_FILE, `auszuege/${name}`]);
  });
});
