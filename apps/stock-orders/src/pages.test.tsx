import type { AiResult, AskAi } from "@pocket-apps/core/ai";
import { act, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AiAnswer } from "./order-ai.ts";
import { fakeAi, fakeObjectUrls, ok, openApp, waitForSaved } from "./test-app.tsx";
import { WORLD } from "./test-data.ts";

const ANSWER: AiAnswer = {
  status: "order",
  message: null,
  kind: "buy",
  name: "ISHSIII-CORE MSCI WLD",
  isin: "IE00B4L5Y983",
  wkn: "A0RPWH",
  date: "2025-02-20",
  time: "09:30",
  shares: 5,
  price: 100,
  fees: 1.5,
  tax: 0,
  total: 501.5,
  savingsPlan: true,
  broker: "DKB",
  venue: "Xetra",
  orderNumber: "444444/44.00",
  settlementDate: "2025-02-24",
};

const pdf = (name = "Neu.pdf") => new File(["%PDF-1.4"], name, { type: "application/pdf" });

/** The text with normal spaces. */
const plain = (element: HTMLElement) => element.textContent.replaceAll("\u00a0", " ");

/** Drops a file onto the page. jsdom has no `DragEvent`. */
function drop(file: File) {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files: [file] } });
  act(() => {
    window.dispatchEvent(event);
  });
}

/** jsdom has no layout: give each element a size, so that the timeline draws. */
function withLayout(width = 600) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    ...{ x: 0, y: 0, top: 0, left: 0, right: width, bottom: 400, width, height: 400 },
    toJSON: () => ({}),
  });
}

describe("the main page", () => {
  it("invites to add the first order", async () => {
    await openApp({ data: { orders: [] } });
    expect(screen.getByRole("heading", { name: "Noch keine Orders" })).toBeInTheDocument();
  });

  it("shows the sums, the securities and the orders of all years", async () => {
    await openApp();
    expect(screen.getByRole("heading", { level: 2, name: "Alle Jahre" })).toBeInTheDocument();
    expect(plain(screen.getByRole("main"))).toContain("Gekauft1.810,00 €3 Käufe");
    const securities = within(screen.getByRole("list", { name: "Wertpapiere" }));
    const [world, apple] = securities.getAllByRole("listitem");
    expect(plain(world!)).toContain("2 Käufe · 14,9975 Anteile · Ø 93,35 €1.400,00 €");
    expect(plain(apple!)).toContain("1 Verkauf · 1 Anteil · Ø 225,00 €225,00 €");
    expect(screen.getByRole("heading", { level: 3, name: "März 2024" })).toBeInTheDocument();
  });

  it("filters by year and security", async () => {
    const { user } = await openApp();
    await user.selectOptions(screen.getByLabelText("Zeitraum"), "2024");
    expect(screen.queryByRole("heading", { name: "Januar 2025" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Wertpapier"), "Apple");
    expect(screen.getByText(/keine Order für dieses Wertpapier/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Zeitraum"), "Alle Jahre");
    expect(screen.getByRole("region", { name: "2 Orders" })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Wertpapier"), "Alle Wertpapiere");
    expect(screen.getByRole("region", { name: "4 Orders" })).toBeInTheDocument();
  });

  it("goes from the timeline to a year and then to the orders of a month", async () => {
    withLayout();
    const { user } = await openApp();
    const timeline = within(screen.getByRole("group", { name: "Zeitstrahl" }));
    const year = timeline.getByRole("button", { name: /^2025/ });
    expect(year.title.replaceAll("\u00a0", " ")).toBe(
      "2025: 3 Orders, gekauft 910,00 €, verkauft 225,00 €",
    );
    expect(screen.getByText(/Verkäufe nach unten/)).toBeInTheDocument();
    await user.click(year);
    expect(screen.getByRole("heading", { level: 2, name: "2025" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Januar 2025: 2 Orders/ }));
    expect(screen.getByRole("heading", { name: "Januar 2025" })).toHaveFocus();
  });

  it("shows only sales, and short years on a narrow screen", async () => {
    withLayout(300);
    const old = Array.from({ length: 11 }, (_, index) => ({
      ...WORLD,
      id: `s${String(index)}`,
      kind: "sell" as const,
      file: null,
      date: `${String(2012 + index)}-05-05`,
    }));
    // The year 2015 has no order: it is on the axis, but it has no button.
    await openApp({ data: { orders: old.filter((order) => !order.date.startsWith("2015")) } });
    expect(screen.getByText("Alle Balken sind Verkäufe.")).toBeInTheDocument();
    expect(screen.getByText("’15")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^2015/ })).not.toBeInTheDocument();
  });
});

describe("a new order", () => {
  it("is read by the AI and saved with its file, under the known name", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({ ask: fakeAi(ok(ANSWER)) });
    drop(pdf());
    expect(await screen.findByLabelText("Anteile")).toHaveValue("5");
    expect(await screen.findByText(/hat die Abrechnung gelesen/)).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue(WORLD.name);
    expect(screen.getByText(/passen zusammen/)).toBeInTheDocument();
    expect(screen.getByText(/auch dein Name, deine Adresse/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(await screen.findByRole("heading", { level: 2, name: WORLD.name })).toBeInTheDocument();
    expect(plain(screen.getByRole("main"))).toContain("Bezahlt501,50 €");
    await waitForSaved(folder, (data) => {
      expect(data.orders[4]).toMatchObject({
        kind: "buy",
        shares: 5,
        feesCents: 150,
        totalCents: 50_150,
        file: { name: "2025-02-20-kauf-a0rpwh.pdf", originalName: "2025-02-20-kauf-a0rpwh.pdf" },
      });
    });
    expect(folder.blobs.has("stock-orders/2025-02-20-kauf-a0rpwh.pdf")).toBe(true);
  });

  it("is typed by hand, with a check of the form", async () => {
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: "Order hinzufügen" }));
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByText("Gib den Namen des Wertpapiers ein.")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveFocus();

    await user.selectOptions(screen.getByLabelText("Wertpapier"), "Apple");
    expect(screen.getByLabelText("ISIN (optional)")).toHaveValue("US0378331005");
    await user.selectOptions(screen.getByLabelText("Wertpapier"), "Neues Wertpapier");
    expect(screen.getByLabelText("Name")).toHaveValue("");
    await user.type(screen.getByLabelText("Name"), "Bäckerei AG");
    const sell = screen.getByRole("radio", { name: "Verkauf" });
    await user.click(sell);
    await user.click(sell);
    expect(sell).toBeChecked();
    await user.clear(screen.getByLabelText("Datum"));
    await user.type(screen.getByLabelText("Datum"), "2025-03-04");
    await user.type(screen.getByLabelText("Anteile"), "2,5");
    await user.type(screen.getByLabelText("Kurs je Anteil"), "10");
    await user.type(screen.getByLabelText("Gebühren (optional)"), "1");
    expect(screen.getByText(/mit Gebühren und Steuern ergibt 24,00/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("Erhalten"), "42");
    await user.click(screen.getByRole("button", { name: "Übernehmen" }));
    expect(screen.getByLabelText("Erhalten")).toHaveValue("24");
    await user.click(screen.getByLabelText("Sparplan"));
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    await waitForSaved(folder, (data) => {
      expect(data.orders[4]).toMatchObject({
        kind: "sell",
        name: "Bäckerei AG",
        isin: "",
        shares: 2.5,
        totalCents: 2400,
        savingsPlan: true,
        file: null,
      });
    });
  });

  it("warns about a duplicate, and can go without the file", async () => {
    const same = { ...ANSWER, date: WORLD.date, shares: 4.9975, total: 500, orderNumber: null };
    const { user } = await openApp({ ask: fakeAi(ok(same)) });
    await user.click(screen.getByRole("button", { name: "Order hinzufügen" }));
    await user.upload(screen.getByLabelText("Abrechnung-Datei"), pdf());
    expect(await screen.findByText(/gibt es wahrscheinlich schon: Kauf vom/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Neu.pdf abwählen" }));
    expect(screen.queryByText("Neu.pdf")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Alle Jahre" })).toBeInTheDocument();
  });

  it("shows why the AI did not read the file, and reads it again", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const nothing = { ...ANSWER, status: "no_order", message: "Das ist ein Kontoauszug." };
    const ask = fakeAi(
      { kind: "offline" },
      ok(nothing),
      ok({ ...nothing, message: null }),
      ok(ANSWER),
      ok(ANSWER),
    );
    const { user } = await openApp({ ask });
    await user.click(screen.getByRole("button", { name: "Order hinzufügen" }));
    await user.upload(screen.getByLabelText("Abrechnung-Datei"), pdf());
    await user.click(await screen.findByRole("button", { name: "Mit KI lesen" }));
    expect(await screen.findByText("Das ist ein Kontoauszug.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    expect(await screen.findByText(/keine Abrechnung gefunden/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mit KI lesen" }));
    await user.click(await screen.findByRole("button", { name: "Noch einmal lesen" }));
    expect(ask).toHaveBeenCalledTimes(5);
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
    await user.click(screen.getByRole("button", { name: "Order hinzufügen" }));
    drop(pdf());
    expect(await screen.findByText("Die KI liest die Abrechnung …")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Abbrechen" })[0]!);
    expect(await screen.findByRole("button", { name: "Mit KI lesen" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says that its file is gone after a reload", async () => {
    const { user } = await openApp({ ask: fakeAi(ok(ANSWER)) });
    await user.click(screen.getByRole("button", { name: "Order hinzufügen" }));
    await user.upload(screen.getByLabelText("Abrechnung-Datei"), pdf());
    await screen.findByText(/hat die Abrechnung gelesen/);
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
    await screen.findByText(/hat die Abrechnung gelesen/);
    folder.writeError = new Error("Kein Platz");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Die Datei wurde nicht gespeichert/)).toBeInTheDocument();
  });
});

describe("a saved order", () => {
  it("changes, and its file gets the new name", async () => {
    fakeObjectUrls();
    const { user, folder } = await openApp({ ask: fakeAi() });
    await user.click(screen.getByRole("button", { name: /20\.01\.2025/ }));
    expect(screen.getByText("111111/11.00")).toBeInTheDocument();
    expect(screen.getByText("Sparplan")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Was ist Valuta?" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(/Tag, an dem das Geld/);
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    expect(screen.getByText("Kauf.pdf")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Datum"));
    await user.type(screen.getByLabelText("Datum"), "2025-01-19");
    await user.click(screen.getByRole("button", { name: "Speichern" }));
    await waitForSaved(folder, (data) => {
      expect(data.orders[0]?.file?.name).toBe("2025-01-19-kauf-a0rpwh.pdf");
    });
    expect(folder.blobs.has("stock-orders/2025-01-19-kauf-a0rpwh.pdf")).toBe(true);
    expect(folder.blobs.has("stock-orders/2025-01-20-kauf-a0rpwh.pdf")).toBe(false);
  });

  it("is deleted with its file, after a question", async () => {
    fakeObjectUrls();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    const { user, folder } = await openApp();
    await user.click(screen.getByRole("button", { name: /20\.01\.2025/ }));
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    expect(confirm).toHaveBeenCalledWith(
      "Kauf vom Mo., 20.01.2025 löschen? Die Abrechnung wird auch gelöscht.",
    );
    await user.click(screen.getByRole("button", { name: "Löschen" }));
    await waitForSaved(folder, (data) => {
      expect(data.orders).toHaveLength(3);
    });
    expect(folder.blobs.size).toBe(0);
  });

  it("shows a sale without a file, and goes back", async () => {
    const { user } = await openApp();
    await user.click(screen.getByRole("button", { name: /Verkauf.*02\.06\.2025/ }));
    expect(plain(screen.getByRole("main"))).toContain("Erhalten225,00 €");
    expect(plain(screen.getByRole("main"))).toContain("Steuern15,00 €");
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(await screen.findByRole("heading", { name: "Alle Jahre" })).toBeInTheDocument();
  });
});
