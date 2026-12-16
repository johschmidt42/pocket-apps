import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ChatTurn } from "./schema.ts";
import { card, chip, fran, openApp, OWN, savedData, waitForSave } from "./test-app.tsx";

// These tests render the whole app with the list of all 360 workouts. See "Longer time limit for
// the tests of the whole trainingsbuch app" in docs/decisions.md.
vi.setConfig({ testTimeout: 15_000 });

describe("Trainingsbuch: results", () => {
  it("logs a time for Fran, saves it and shows it in the list and the history", async () => {
    const { folder, user } = await openApp();

    await user.click(card("Fran"));
    expect(screen.getByRole("heading", { level: 2, name: "Fran" })).toBeInTheDocument();
    // The plan: the heading, then each exercise with its amount in a column.
    const plan = screen.getByRole("region", { name: "Ablauf" });
    expect(within(plan).getByText("21-15-9")).toBeInTheDocument();
    expect(within(plan).getByText("reps for time of")).toBeInTheDocument();
    expect(
      within(within(plan).getAllByRole("list")[0]!)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["Thruster, 43 kg", "Pull-up"]);

    expect(screen.getByText("Noch kein Ergebnis")).toBeInTheDocument();
    expect(screen.getByText("Noch kein Ergebnis. Trage dein erstes Ergebnis ein.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Ergebnis eintragen" }));
    const dialog = screen.getByRole("dialog", { name: "Ergebnis eintragen" });
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Bitte eine Zeit eingeben");

    await user.clear(within(dialog).getByLabelText("Datum"));
    await user.type(within(dialog).getByLabelText("Datum"), "2026-11-17");
    await user.selectOptions(within(dialog).getByLabelText("Rx / Scaled"), "scaled");
    await user.type(within(dialog).getByLabelText("Minuten"), "6");
    await user.type(within(dialog).getByLabelText("Sekunden"), "5");
    // Fran has one exercise with a weight: the first row of weights has the thruster.
    const weights = within(dialog).getByRole("group", { name: "Gewichte (optional)" });
    expect(within(weights).getByLabelText("Übung 1")).toHaveDisplayValue("Thruster");
    await user.type(within(weights).getByLabelText("Gewicht in kg 1"), "schwer");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(within(dialog).getByText(/Bitte ein Gewicht in kg eingeben/)).toBeInTheDocument();

    await user.clear(within(weights).getByLabelText("Gewicht in kg 1"));
    await user.type(within(weights).getByLabelText("Gewicht in kg 1"), "30");
    // A second weight needs its exercise.
    await user.click(within(weights).getByRole("button", { name: "Gewicht hinzufügen" }));
    await user.type(within(weights).getByLabelText("Gewicht in kg 2"), "10");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(within(dialog).getByText("Bitte zu jedem Gewicht eine Übung wählen.")).toBeVisible();
    const choices = within(weights).getByLabelText("Übung 2");
    expect(
      within(choices)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Übung wählen …", "Thruster", "Pull-up", "Ohne Übung (z. B. Weste)"]);
    await user.selectOptions(choices, "pull-up");
    // A third row without a weight does not count.
    await user.click(within(weights).getByRole("button", { name: "Gewicht hinzufügen" }));
    expect(within(weights).getByLabelText("Übung 3")).toHaveDisplayValue("Übung wählen …");
    await user.type(within(dialog).getByLabelText("Notizen (optional)"), "Pull-ups mit Band");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const best = screen.getByRole("complementary", { name: "Dein Bestwert" });
    expect(best).toHaveTextContent("6:05Scaled · 17.11.2026 · 1 Versuch");
    expect(screen.getByText("Di., 17.11.2026 · Thruster 30 kg, Pull-up 10 kg")).toBeInTheDocument();
    expect(screen.getByText("Pull-ups mit Band")).toBeInTheDocument();
    await waitForSave();
    expect(savedData(folder).results).toEqual([
      {
        id: expect.any(String) as string,
        workoutId: "fran",
        date: "2026-11-17",
        division: "scaled",
        score: { kind: "time", seconds: 365 },
        loads: [
          { exercise: "thruster", kg: 30 },
          { exercise: "pull-up", kg: 10 },
        ],
        notes: "Pull-ups mit Band",
        aiChat: null,
      },
    ]);

    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));
    expect(card("Fran", true)).toHaveTextContent("6:05Scaled1 Ergebnis");
  });

  it("counts the done workouts, filters them by status and opens one from the history", async () => {
    const { user } = await openApp({
      workouts: [],
      results: [fran("r1", 365, { division: "scaled" })],
    });

    // Each section shows how many of its workouts the user did.
    const girls = () => screen.getByRole("region", { name: "The Girls" });
    expect(girls()).toHaveTextContent("1 von 33 gemacht");
    expect(
      within(girls()).getByRole("progressbar", { name: "The Girls: gemachte Workouts" }),
    ).toBeInTheDocument();

    // The status filter shows the done or the open workouts.
    await user.click(chip("Status", "Gemacht"));
    expect(within(girls()).getAllByRole("button")).toHaveLength(1);
    expect(screen.queryByRole("region", { name: /^Hero/ })).not.toBeInTheDocument();
    await user.click(chip("Status", "Offen"));
    expect(within(girls()).getAllByRole("button")).toHaveLength(32);
    expect(girls()).toHaveTextContent("1 von 33 gemacht");
    expect(screen.queryByRole("button", { name: /^Fran/ })).not.toBeInTheDocument();
    await user.click(chip("Status", "Offen"));
    expect(chip("Status", "Offen")).toBeChecked();
    await user.click(chip("Kategorie", "Eigene"));
    expect(
      screen.getByText("Hier gibt es kein offenes Workout. Du hast alle gemacht."),
    ).toBeInTheDocument();
    await user.click(chip("Status", "Gemacht"));
    expect(
      screen.getByText(
        "Hier hast du noch kein Workout gemacht. Trage ein Ergebnis ein, dann steht das Workout hier.",
      ),
    ).toBeInTheDocument();
    await user.click(chip("Status", "Alle"));
    await user.click(chip("Kategorie", "Alle"));

    await user.click(screen.getByRole("tab", { name: "Verlauf" }));
    await user.click(screen.getByRole("button", { name: /^Fran.*6:05/ }));
    expect(screen.getByRole("heading", { level: 2, name: "Fran" })).toBeInTheDocument();
  });

  it("marks the best result, edits a result and removes it", async () => {
    const { folder, user } = await openApp({
      workouts: [],
      results: [
        // A weight from before schema version 4 has no exercise.
        fran("a", 300, { loads: [{ exercise: null, kg: 40 }] }),
        fran("b", 280, { date: "2026-11-10" }),
      ],
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);

    await user.click(card("Fran", true));
    const list = screen.getByRole("region", { name: "Deine Ergebnisse" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringMatching(/^4:40RxBestwert/) as string,
      expect.stringMatching(/^5:00Rx/) as string,
    ]);
    expect(screen.getByRole("region", { name: "Fortschritt" })).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Ergebnis vom So., 01.11.2026 bearbeiten" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Ergebnis bearbeiten" });
    expect(within(list).getByText("So., 01.11.2026 · mit 40 kg")).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Minuten")).toHaveValue("5");
    // The AI fills only a new result.
    expect(
      within(dialog).queryByRole("button", { name: "Mit KI ausfüllen" }),
    ).not.toBeInTheDocument();
    expect(within(dialog).getByLabelText("Gewicht in kg 1")).toHaveValue("40");
    // The old weight was for the only exercise of Fran with a weight.
    expect(within(dialog).getByLabelText("Übung 1")).toHaveDisplayValue("Thruster");
    await user.click(within(dialog).getByRole("button", { name: "Gewicht 1 entfernen" }));
    expect(within(dialog).queryByLabelText("Gewicht in kg 1")).not.toBeInTheDocument();
    await user.clear(within(dialog).getByLabelText("Minuten"));
    await user.type(within(dialog).getByLabelText("Minuten"), "4");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(within(list).getByText("4:00")).toBeInTheDocument();
    expect(within(list).getByText("So., 01.11.2026")).toBeInTheDocument();

    const remove = screen.getByRole("button", { name: "Ergebnis vom So., 01.11.2026 löschen" });
    await user.click(remove);
    expect(within(list).getByText("4:00")).toBeInTheDocument();
    confirm.mockReturnValue(true);
    await user.click(remove);
    expect(within(list).queryByText("4:00")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Fortschritt" })).not.toBeInTheDocument();
    await waitForSave();
    expect(savedData(folder).results.map((result) => result.id)).toEqual(["b"]);
  });

  it("shows the chat with the AI of a result, keeps it after a change, removes its photo", async () => {
    // jsdom has no object URLs.
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: () => "blob:board",
    });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: () => undefined });
    const chat: ChatTurn[] = [
      {
        id: "t1",
        role: "user",
        text: "Fran 5:00",
        photo: { name: "board.jpg", file: "chat-t1.jpg" },
      },
      { id: "t2", role: "assistant", text: "Rx oder Scaled?", photo: null },
      // A photo of a chat from before version 10.0, a photo that is gone, a photo that does not load.
      { id: "t3", role: "user", text: "Rx", photo: { name: "alt.jpg", file: null } },
      { id: "t4", role: "user", text: "Hier", photo: { name: "weg.jpg", file: "chat-t4.jpg" } },
      { id: "t5", role: "user", text: "Und", photo: { name: "kaputt.jpg", file: "chat-t5.jpg" } },
      { id: "t6", role: "assistant", text: "Fran in 5:00, Rx.", photo: null },
    ];
    const { folder, user } = await openApp({
      workouts: [],
      results: [fran("a", 300, { aiChat: chat }), fran("b", 280, { date: "2026-11-10" })],
    });
    folder.blobs.set("trainingsbuch/chat-t1.jpg", new Blob(["jpeg"], { type: "image/jpeg" }));
    // A read that fails, for example without a connection to Dropbox.
    const readBlob = folder.readBlob;
    folder.readBlob = (path) =>
      path.endsWith("chat-t5.jpg") ? Promise.reject(new Error("offline")) : readBlob(path);

    await user.click(card("Fran", true));
    // Only the result from the chat has the button.
    expect(screen.getAllByRole("button", { name: /^KI-Chat vom/ }).map((b) => b.ariaLabel)).toEqual(
      ["KI-Chat vom So., 01.11.2026 ansehen"],
    );
    await user.click(screen.getByRole("button", { name: "KI-Chat vom So., 01.11.2026 ansehen" }));
    const chatDialog = screen.getByRole("dialog", { name: "Chat zum Eintrag" });
    expect(within(chatDialog).getByText("Fran 5:00")).toBeInTheDocument();
    expect(await within(chatDialog).findByRole("img", { name: "Foto: board.jpg" })).toHaveAttribute(
      "src",
      "blob:board",
    );
    expect(within(chatDialog).getByText("alt.jpg – Foto nicht gespeichert")).toBeInTheDocument();
    expect(await within(chatDialog).findByText("weg.jpg – nicht gefunden")).toBeInTheDocument();
    expect(
      await within(chatDialog).findByText("kaputt.jpg – lädt nicht. Prüfe die Verbindung."),
    ).toBeInTheDocument();
    expect(within(chatDialog).getByText("Fran in 5:00, Rx.")).toBeInTheDocument();
    await user.click(within(chatDialog).getByRole("button", { name: "Close" }));

    await user.click(
      screen.getByRole("button", { name: "Ergebnis vom So., 01.11.2026 bearbeiten" }),
    );
    const dialog = screen.getByRole("dialog", { name: "Ergebnis bearbeiten" });
    await user.type(within(dialog).getByLabelText("Notizen (optional)"), "Kipping");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    await waitForSave();
    expect(savedData(folder).results.find((result) => result.id === "a")).toMatchObject({
      notes: "Kipping",
      aiChat: chat,
    });

    // The photo goes with its result.
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Ergebnis vom So., 01.11.2026 löschen" }));
    await waitForSave();
    expect(folder.blobs.has("trainingsbuch/chat-t1.jpg")).toBe(false);
  });

  it("draws the progress with the score of each point", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      right: 640,
      bottom: 400,
      width: 640,
      height: 400,
      toJSON: () => ({}),
    });
    const { user } = await openApp({
      workouts: [],
      results: [fran("a", 300, { division: "scaled" }), fran("b", 280, { date: "2026-11-10" })],
    });

    await user.click(card("Fran", true));

    const chart = screen.getByRole("region", { name: "Fortschritt" });
    expect(within(chart).getByText("10.11.26")).toBeInTheDocument();
    expect(within(chart).getByText("5:00")).toBeInTheDocument();
    expect(within(chart).getByText("4:40")).toBeInTheDocument();
    // The legend explains the points: filled for Rx, hollow for Scaled.
    expect(within(chart).getByText("Rx")).toBeInTheDocument();
    expect(within(chart).getByText("Scaled")).toBeInTheDocument();
  });

  it("logs rounds and reps, and a weight", async () => {
    const { user } = await openApp({
      workouts: [
        { ...OWN, id: "amrap", name: "AMRAP 20", scoreType: "rounds-reps", timeCapMinutes: null },
        { ...OWN, id: "max", name: "1RM Clean", scoreType: "load", timeCapMinutes: null },
      ],
      results: [],
    });

    await user.click(card("AMRAP 20"));
    await user.click(screen.getByRole("button", { name: "Ergebnis eintragen" }));
    let dialog = screen.getByRole("dialog", { name: "Ergebnis eintragen" });
    await user.type(within(dialog).getByLabelText("Runden"), "14");
    await user.type(within(dialog).getByLabelText("Extra-Wiederholungen"), "7");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(screen.getAllByText("14 Runden + 7 Wdh.")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));
    await user.click(card("1RM Clean"));
    await user.click(screen.getByRole("button", { name: "Ergebnis eintragen" }));
    dialog = screen.getByRole("dialog", { name: "Ergebnis eintragen" });
    expect(within(dialog).queryByRole("group", { name: "Gewichte (optional)" })).toBeNull();
    await user.type(within(dialog).getByLabelText("Gewicht in kg"), "82,5");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));
    expect(screen.getAllByText("82,5 kg")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Ergebnis eintragen" }));
    expect(screen.getByRole("dialog", { name: "Ergebnis eintragen" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("says so when there are no results yet", async () => {
    const { user } = await openApp();

    await user.click(screen.getByRole("tab", { name: "Verlauf" }));

    expect(
      screen.getByText("Noch keine Ergebnisse. Wähle ein Workout und trage dein Ergebnis ein."),
    ).toBeInTheDocument();
  });
});
