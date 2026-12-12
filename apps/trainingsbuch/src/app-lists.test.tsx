import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OWN, card, fran, openApp, savedData, waitForSave } from "./test-app.tsx";

// These tests render the whole app with the list of all 360 workouts. See "Longer time limit for
// the tests of the whole trainingsbuch app" in docs/decisions.md.
vi.setConfig({ testTimeout: 15_000 });

describe("Trainingsbuch: favorites and the workouts to do next", () => {
  it("marks a workout as favorite and as next, and shows it in both tabs", async () => {
    const { folder, user } = await openApp();

    await user.click(screen.getByRole("tab", { name: "Als Nächstes" }));
    expect(
      screen.getByText("Noch nichts geplant. Öffne ein Workout und tippe auf „Als Nächstes“."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Favoriten" }));
    expect(
      screen.getByText("Noch keine Favoriten. Öffne ein Workout und tippe auf „Favorit“."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Workouts" }));
    await user.click(card("Fran"));
    const favorite = screen.getByRole("button", { name: "Favorit" });
    const next = screen.getByRole("button", { name: "Als Nächstes" });
    expect(favorite).toHaveAttribute("aria-pressed", "false");
    await user.click(favorite);
    await user.click(next);
    expect(favorite).toHaveAttribute("aria-pressed", "true");
    expect(next).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Alle Workouts" }));
    expect(
      screen.getByRole("button", { name: "Fran Noch nicht gemacht, Als Nächstes, Favorit" }),
    ).toBeInTheDocument();

    await waitForSave();
    expect(savedData(folder)).toMatchObject({ favorites: ["fran"], upNext: ["fran"] });

    // The cards in the list are the cards of the tab Workouts, with all marks.
    await user.click(screen.getByRole("tab", { name: "Favoriten" }));
    await user.click(
      within(screen.getByRole("list", { name: "Favoriten" })).getByRole("button", {
        name: "Fran Noch nicht gemacht, Als Nächstes, Favorit",
      }),
    );
    expect(screen.getByRole("heading", { level: 2, name: "Fran" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Favorit" }));
    expect(screen.getByRole("button", { name: "Favorit" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("moves a workout with the arrow keys on its grip and takes it off a list", async () => {
    const { folder, user } = await openApp({
      workouts: [OWN],
      results: [fran("r1", 245)],
      favorites: ["cindy", "fran", "own1", "gone"],
      upNext: ["fran"],
    });
    await user.click(screen.getByRole("tab", { name: "Favoriten" }));

    const favorites = screen.getByRole("list", { name: "Favoriten" });
    // An ID without a workout does not show.
    expect(within(favorites).getAllByRole("listitem")).toHaveLength(3);
    expect(within(favorites).getByText("4:05")).toBeInTheDocument();

    within(favorites).getByRole("button", { name: "Montag Chipper verschieben" }).focus();
    await user.keyboard("{ArrowUp}");
    expect(
      within(screen.getByRole("list", { name: "Favoriten" }))
        .getAllByRole("button", { name: /verschieben$/ })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Cindy verschieben", "Montag Chipper verschieben", "Fran verschieben"]);
    expect(screen.getByRole("button", { name: "Montag Chipper verschieben" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cindy aus „Favoriten“ entfernen" }));
    expect(
      screen.getByRole("button", { name: "Montag Chipper aus „Favoriten“ entfernen" }),
    ).toHaveFocus();

    // The last row of a list: the focus goes to the heading.
    await user.click(screen.getByRole("tab", { name: "Als Nächstes" }));
    await user.click(screen.getByRole("button", { name: "Fran aus „Als Nächstes“ entfernen" }));
    expect(screen.getByRole("heading", { name: "Als Nächstes" })).toHaveFocus();

    await waitForSave();
    expect(savedData(folder)).toMatchObject({ favorites: ["own1", "fran", "gone"], upNext: [] });
  });

  it("takes a workout off „Als Nächstes“ when the user enters a result", async () => {
    const { folder, user } = await openApp({
      workouts: [],
      results: [],
      upNext: ["fran", "cindy"],
    });
    await user.click(screen.getByRole("button", { name: "Fran Noch nicht gemacht, Als Nächstes" }));

    await user.click(screen.getByRole("button", { name: "Ergebnis eintragen" }));
    const dialog = screen.getByRole("dialog", { name: "Ergebnis eintragen" });
    await user.type(within(dialog).getByLabelText("Minuten"), "4");
    await user.click(within(dialog).getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("button", { name: "Als Nächstes" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await waitForSave();
    expect(savedData(folder).upNext).toEqual(["cindy"]);
  });
});
