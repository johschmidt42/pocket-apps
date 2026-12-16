import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "./app.tsx";
import { card, chip, fran, openApp, savedData, waitForSave } from "./test-app.tsx";

// These tests render the whole app with the list of all 360 workouts. See "Longer time limit for
// the tests of the whole trainingsbuch app" in docs/decisions.md.
vi.setConfig({ testTimeout: 15_000 });

describe("Trainingsbuch: the list of workouts", () => {
  it("asks where the data lives", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { level: 2, name: "Wo sollen deine Daten liegen?" }),
    ).toBeInTheDocument();
  });

  it("lists the built-in workouts as cards in sections and finds them by search", async () => {
    const { user } = await openApp();

    const girls = screen.getByRole("region", { name: "The Girls" });
    const fran = within(girls).getByRole("button", { name: "Fran Noch nicht gemacht" });
    expect(fran).toHaveAccessibleDescription(/^21-15-9 reps for time of/);
    expect(fran).toHaveAccessibleDescription(/Übungen: Thruster, Pull-up$/);
    expect(fran).toHaveTextContent("For Time · ca. 5–10 min");
    expect(screen.getByRole("region", { name: "Hero" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Open 2026" })).toBeInTheDocument();

    // The list has more than 350 cards: a query by label checks each element and is slow here.
    // A query by role finds the search field fast.
    await user.type(screen.getByRole("searchbox", { name: "Suchen" }), "thruster pull");
    expect(screen.getByRole("button", { name: "Fran Noch nicht gemacht" })).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "Suchen" }), " zzz");
    expect(screen.getByText("Kein Workout passt zu „thruster pull zzz“.")).toBeInTheDocument();
  });

  it("shows the usual duration with a suggested time cap, the official time cap or the length", async () => {
    const { user } = await openApp();

    await user.click(card("Fran"));
    const fran = screen.getByRole("complementary", { name: "Dauer" });
    expect(fran).toHaveTextContent("ca. 5–10 min");
    expect(fran).toHaveTextContent("Vorschlag für den Time Cap: 12 min");
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));

    // Lynne has rests as needed: no time cap.
    await user.click(card("Lynne"));
    const lynne = screen.getByRole("complementary", { name: "Dauer" });
    expect(lynne).toHaveTextContent(/^Dauerca. 20–40 min$/);
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));

    // An AMRAP is always as long as its minutes.
    await user.click(card("Cindy"));
    expect(screen.getByRole("complementary", { name: "Dauer" })).toHaveTextContent(/^Dauer20 min$/);
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));

    // An Open workout with an official time cap.
    await user.click(card("Open 24.1"));
    expect(screen.getByRole("complementary", { name: "Time Cap" })).toHaveTextContent(
      /^Time Cap15 min$/,
    );
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));

    // No source has a credible time for Feeks.
    await user.click(card("Feeks"));
    expect(screen.queryByRole("complementary", { name: "Dauer" })).not.toBeInTheDocument();
  });

  it("shows The Girls in four groups, in the order of the poster", async () => {
    await openApp({ workouts: [], results: [fran("r1", 245)] });

    const girls = screen.getByRole("region", { name: "The Girls" });
    const groups = within(girls).getAllByRole("region");
    expect(groups.map((group) => group.getAttribute("aria-labelledby"))).toEqual([
      "group-girls-body",
      "group-girls-props",
      "group-girls-mix",
      "group-girls-heavy",
    ]);
    const body = within(girls).getByRole("region", { name: "Just Yo' Body" });
    expect(within(body).getByText("Nur Übungen mit dem eigenen Körper.")).toBeInTheDocument();
    expect(within(body).getAllByRole("button")[0]).toHaveAccessibleName(
      "Barbara Noch nicht gemacht",
    );
    // Each group counts its done workouts.
    const mix = within(girls).getByRole("region", { name: "Mix It Up" });
    expect(mix).toHaveTextContent("1 von 13 gemacht");
    expect(within(mix).getByRole("button", { name: "Fran Gemacht" })).toBeInTheDocument();
  });

  it("filters the workouts by category", async () => {
    const { user } = await openApp();

    await user.click(chip("Kategorie", "Eigene"));
    expect(screen.queryByRole("region", { name: /The Girls/ })).not.toBeInTheDocument();
    expect(
      screen.getByText("Du hast noch kein eigenes Workout. Lege eins mit „Eigenes Workout“ an."),
    ).toBeInTheDocument();

    // A second click on the chosen chip does not clear the filter.
    await user.click(chip("Kategorie", "Eigene"));
    expect(chip("Kategorie", "Eigene")).toBeChecked();
    await user.click(chip("Kategorie", "Alle"));
    expect(screen.getByRole("region", { name: "The Girls" })).toBeInTheDocument();
  });

  it("offers kg, lb, Männer and Frauen only for a workout with a load", async () => {
    const { user } = await openApp();
    await user.click(card("Angie"));
    expect(screen.getByRole("heading", { level: 2, name: "Angie" })).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Einheiten" })).not.toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Gewichte für" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));
    await user.click(card("Fran"));
    expect(screen.getByRole("radiogroup", { name: "Einheiten" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Gewichte für" })).toBeInTheDocument();
  });

  it("links a built-in workout to its official page", async () => {
    const { user } = await openApp();
    await user.click(card("Fran"));
    const link = screen.getByRole("link", { name: "Auf crossfit.com ansehen" });
    expect(link).toHaveAttribute("href", "https://www.crossfit.com/benchmark/fran");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("keeps a distance in meters in a workout without a load, also after lb", async () => {
    const { user } = await openApp();
    await user.click(card("Fran"));
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Einheiten" })).getByRole("radio", {
        name: "lb",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));
    await user.click(card("Jerry"));
    const plan = screen.getByRole("region", { name: "Ablauf" });
    expect(within(plan).getAllByText(/1600 m/).length).toBeGreaterThan(0);
    expect(within(plan).queryByText(/mile/)).not.toBeInTheDocument();
  });

  it("shows the loads in lb and keeps the choice in the data file", async () => {
    const { folder, user } = await openApp();
    await user.click(card("Fran"));
    const plan = screen.getByRole("region", { name: "Ablauf" });

    await user.click(
      within(screen.getByRole("radiogroup", { name: "Einheiten" })).getByRole("radio", {
        name: "lb",
      }),
    );
    expect(within(plan).getByText("Thruster, 95 lb")).toBeInTheDocument();
    await waitForSave();
    expect(savedData(folder).units).toBe("imperial");
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Einheiten" })).getByRole("radio", {
        name: "kg",
      }),
    );
    expect(within(plan).getByText("Thruster, 43 kg")).toBeInTheDocument();
  });

  it("shows the loads for women and keeps the choice in the data file", async () => {
    const { folder, user } = await openApp();
    await user.click(card("Fran"));
    const plan = screen.getByRole("region", { name: "Ablauf" });
    const loadsFor = within(screen.getByRole("radiogroup", { name: "Gewichte für" }));
    expect(loadsFor.getByRole("radio", { name: "Männer" })).toBeChecked();

    await user.click(loadsFor.getByRole("radio", { name: "Frauen" }));
    expect(within(plan).getByText("Thruster, 29 kg")).toBeInTheDocument();
    await waitForSave();
    expect(savedData(folder).loadsFor).toBe("women");
    // The two switches work together.
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Einheiten" })).getByRole("radio", {
        name: "lb",
      }),
    );
    expect(within(plan).getByText("Thruster, 65 lb")).toBeInTheDocument();
  });
});
