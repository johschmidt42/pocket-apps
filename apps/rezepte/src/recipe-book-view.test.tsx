import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RecipeBookView } from "./recipe-book-view.tsx";
import { DataFileProvider, type Recipe } from "./schema.ts";

const FILE = "rezepte/rezepte.json";

const SOUP: Recipe = {
  id: "a1",
  title: "Linsensuppe",
  servings: 4,
  minutes: 45,
  labels: ["vegan", "Suppe"],
  ingredients: [
    { id: "i1", amount: 200, unit: "g", name: "rote Linsen" },
    { id: "i2", amount: 1, unit: null, name: "Zwiebel" },
    { id: "i3", amount: null, unit: null, name: "Salz" },
  ],
  steps: [
    { id: "s1", text: "Zwiebel würfeln." },
    { id: "s2", text: "Linsen 20 Minuten kochen." },
  ],
  notes: "Mit Zitrone.",
};

const CAKE: Recipe = {
  id: "b2",
  title: "Apfelkuchen",
  servings: null,
  minutes: null,
  labels: ["Backen"],
  ingredients: [],
  steps: [],
  notes: "",
};

const PASTA: Recipe = {
  id: "c3",
  title: "Zucchini-Pasta",
  servings: 1,
  minutes: 20,
  labels: ["vegan", "schnell"],
  ingredients: [{ id: "i4", amount: 1, unit: null, name: "Zucchini" }],
  steps: [],
  notes: "",
};

function fileText(recipes: Recipe[]): string {
  return JSON.stringify({
    app: "rezepte",
    schemaVersion: 1,
    savedWith: "1.0",
    savedAt: "2026-12-07T12:00:00.000Z",
    data: { recipes },
  });
}

async function openBook(recipes: Recipe[] = [SOUP, CAKE, PASTA]) {
  const folder = createMemoryFolder();
  folder.files.set(FILE, { text: fileText(recipes), lastModified: 1 });
  const user = userEvent.setup();
  const { unmount } = render(
    <DataFileProvider folderHost={createMemoryFolderHost({ saved: folder })}>
      <RecipeBookView />
    </DataFileProvider>,
  );
  await screen.findByRole("main");
  return { folder, user, unmount };
}

/** The recipes of the data file, after the next save. */
async function savedRecipes(folder: ReturnType<typeof createMemoryFolder>): Promise<Recipe[]> {
  await screen.findByText("Gespeichert");
  const text = folder.files.get(FILE)?.text ?? "";
  return (JSON.parse(text) as { data: { recipes: Recipe[] } }).data.recipes;
}

/** The cards of the list. The name of each card is the title of its recipe. */
function listedRecipes(): HTMLElement[] {
  return within(screen.getByRole("list", { name: /Rezepte/ })).getAllByRole("button");
}

/** Checks the titles of the cards, in order. */
function expectTitles(titles: string[]): void {
  const cards = listedRecipes();
  expect(cards).toHaveLength(titles.length);
  titles.forEach((title, index) => {
    expect(cards[index]).toHaveAccessibleName(title);
  });
}

describe("RecipeBookView: the list", () => {
  it("shows all recipes from A to Z with their facts", async () => {
    await openBook();

    expectTitles(["Apfelkuchen", "Linsensuppe", "Zucchini-Pasta"]);
    expect(screen.getByText("3 Rezepte")).toBeInTheDocument();
    const soup = screen.getByRole("button", { name: "Linsensuppe" });
    expect(soup).toHaveAccessibleDescription(
      "45 Min., 4 Portionen, 3 Zutaten, Labels: vegan, Suppe",
    );
    expect(screen.getByRole("button", { name: "Zucchini-Pasta" })).toHaveAccessibleDescription(
      "20 Min., 1 Portion, 1 Zutat, Labels: vegan, schnell",
    );
  });

  it("finds recipes by title and by ingredient", async () => {
    const { user } = await openBook();

    await user.type(screen.getByLabelText("Suchen"), "zucchini");

    expectTitles(["Zucchini-Pasta"]);
    expect(screen.getByText("1 von 3 Rezepten")).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Suchen"));
    await user.type(screen.getByLabelText("Suchen"), "linsen");
    expectTitles(["Linsensuppe"]);
  });

  it("filters by all chosen labels", async () => {
    const { user } = await openBook();
    const labels = screen.getByRole("group", { name: "Nach Labels filtern" });

    await user.click(within(labels).getByRole("button", { name: "vegan" }));
    expectTitles(["Linsensuppe", "Zucchini-Pasta"]);

    await user.click(within(labels).getByRole("button", { name: "schnell" }));
    expectTitles(["Zucchini-Pasta"]);

    await user.click(within(labels).getByRole("button", { name: "vegan" }));
    expectTitles(["Zucchini-Pasta"]);
    expect(within(labels).getByRole("button", { name: "schnell" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("says when no recipe matches and resets the search and the filter", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Backen" }));
    await user.type(screen.getByLabelText("Suchen"), "Suppe");

    expect(screen.getByText("Kein Rezept passt zu deiner Suche.")).toBeInTheDocument();
    expect(screen.getByText("0 von 3 Rezepten")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Filter zurücksetzen" }));

    expect(listedRecipes()).toHaveLength(3);
    expect(screen.getByLabelText("Suchen")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Backen" })).toHaveAttribute("aria-pressed", "false");
  });

  it("counts one recipe in the singular", async () => {
    const { user } = await openBook([CAKE]);

    expect(screen.getByText("1 Rezept")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Suchen"), "Brot");
    expect(screen.getByText("0 von 1 Rezept")).toBeInTheDocument();
  });

  it("shows a start screen without recipes", async () => {
    const { user } = await openBook([]);

    expect(screen.getByText("Noch keine Rezepte")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Nach Labels filtern" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Erstes Rezept anlegen" }));

    expect(screen.getByRole("heading", { level: 2, name: "Neues Rezept" })).toBeInTheDocument();
  });
});

describe("RecipeBookView: a new recipe", () => {
  it("adds a recipe with all fields, shows it and saves it", async () => {
    const { folder, user } = await openBook([SOUP]);

    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    expect(window.location.hash).toBe("#neu");
    const name = screen.getByLabelText("Name");
    expect(name).toHaveFocus();
    await user.type(name, "Pfannkuchen");
    await user.type(screen.getByLabelText("Portionen"), "2x");
    await user.type(screen.getByLabelText("Zeit"), "25");
    await user.click(screen.getByRole("button", { name: "vegan" }));
    await user.type(screen.getByLabelText("Neues Label"), "süß{Enter}");
    await user.type(screen.getByLabelText("Zutaten"), "250 ml Milch{Enter}2 Eier{Enter}Salz");
    // Enter in a step adds the next step and moves the cursor into it.
    await user.type(screen.getByLabelText("Schritt 1"), "Verrühren.{Enter}Ausbacken.");
    expect(screen.getByLabelText("Schritt 2")).toHaveValue("Ausbacken.");
    await user.type(screen.getByLabelText("Notizen"), "Dünn!");
    expect(screen.getByLabelText("Portionen")).toHaveValue("2");
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    const heading = screen.getByRole("heading", { level: 2, name: "Pfannkuchen" });
    expect(heading).toHaveFocus();
    expect(screen.getByText("25 Min.")).toBeInTheDocument();
    expect(screen.getByText("2 Portionen")).toBeInTheDocument();
    expect(
      within(screen.getByRole("list", { name: "Labels" })).getAllByRole("listitem"),
    ).toHaveLength(2);
    const ingredients = within(screen.getByRole("region", { name: "Zutaten" }));
    for (const name of ["250 ml Milch", "2 Eier", "Salz"]) {
      expect(ingredients.getByRole("checkbox", { name })).not.toBeChecked();
    }
    const steps = within(screen.getByRole("region", { name: "Zubereitung" }));
    expect(steps.getAllByRole("checkbox")).toHaveLength(2);
    expect(steps.getByRole("checkbox", { name: "Verrühren." })).toBeInTheDocument();
    expect(steps.getByRole("checkbox", { name: "Ausbacken." })).toBeInTheDocument();
    expect(screen.getByLabelText("Notizen")).toHaveValue("Dünn!");

    const saved = await savedRecipes(folder);
    expect(saved[1]).toMatchObject({
      title: "Pfannkuchen",
      servings: 2,
      minutes: 25,
      labels: ["vegan", "süß"],
      notes: "Dünn!",
    });

    // The form was replaced: "back" shows the list.
    act(() => {
      window.history.back();
    });
    expect(await screen.findByRole("heading", { name: "Alle Rezepte" })).toBeInTheDocument();
    expectTitles(["Linsensuppe", "Pfannkuchen"]);
  });

  it("needs a name to save", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    expect(screen.getByRole("button", { name: "Speichern" })).toBeDisabled();
    await user.type(screen.getByLabelText("Name"), "   ");
    expect(screen.getByRole("button", { name: "Speichern" })).toBeDisabled();
  });

  it("goes back to the list after a cancel", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await user.type(screen.getByLabelText("Name"), "Brot");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(await screen.findByRole("heading", { name: "Alle Rezepte" })).toBeInTheDocument();
    expect(listedRecipes()).toHaveLength(3);
  });
});

describe("RecipeBookView: one recipe", () => {
  it("shows the recipe, and the back button shows the list again", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));

    expect(window.location.hash).toBe("#a1");
    expect(screen.getByRole("heading", { level: 2, name: "Linsensuppe" })).toBeInTheDocument();
    expect(screen.getByText("45 Min.")).toBeInTheDocument();
    expect(screen.getByText("4 Portionen")).toBeInTheDocument();
    expect(screen.getByText("200 g")).toBeInTheDocument();
    expect(screen.getByText("rote Linsen")).toBeInTheDocument();
    expect(screen.getByText("Linsen 20 Minuten kochen.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Alle Rezepte" }));

    expect(await screen.findByRole("heading", { name: "Alle Rezepte" })).toBeInTheDocument();
  });

  it("shows a recipe without ingredients, steps and numbers", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Apfelkuchen" }));

    expect(screen.getByText("Keine Zutaten.")).toBeInTheDocument();
    expect(screen.getByText("Keine Schritte.")).toBeInTheDocument();
    // Nothing to check off: no hint.
    expect(screen.queryByText(/Zum Abhaken/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Portion/)).not.toBeInTheDocument();
  });

  it("shows the recipe of the address after a reload", async () => {
    window.history.replaceState(null, "", "/#c3");
    await openBook();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Zucchini-Pasta" }),
    ).toBeInTheDocument();
  });

  it("saves the notes while the user types", async () => {
    const { folder, user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));

    await user.type(screen.getByLabelText("Notizen"), " Mehr Kreuzkümmel.");

    const saved = await savedRecipes(folder);
    expect(saved[0]?.notes).toBe("Mit Zitrone. Mehr Kreuzkümmel.");
  });

  it("changes a recipe in the form and keeps its place in the list", async () => {
    const { folder, user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const name = screen.getByLabelText("Name");
    expect(name).toHaveFocus();
    expect(name).toHaveValue("Linsensuppe");
    expect(screen.getByLabelText("Zutaten")).toHaveValue("200 g rote Linsen\n1 Zwiebel\nSalz");
    await user.clear(name);
    await user.type(name, "Rote Linsensuppe");
    await user.clear(screen.getByLabelText("Zeit"));
    // A label switch: "Suppe" goes away.
    await user.click(screen.getByRole("button", { name: "Suppe" }));
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect(screen.getByRole("heading", { level: 2, name: "Rote Linsensuppe" })).toHaveFocus();
    expect(screen.queryByText("45 Min.")).not.toBeInTheDocument();
    const saved = await savedRecipes(folder);
    expect(saved[0]).toMatchObject({
      id: "a1",
      title: "Rote Linsensuppe",
      minutes: null,
      labels: ["vegan"],
    });
  });

  it("keeps the recipe after a cancel of the form", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));

    await user.type(screen.getByLabelText("Name"), " neu");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(screen.getByRole("heading", { level: 2, name: "Linsensuppe" })).toHaveFocus();
  });

  it("opens a recipe without its form after the back button closed the form", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));

    act(() => {
      window.history.back();
    });
    await user.click(await screen.findByRole("button", { name: "Linsensuppe" }));

    expect(screen.getByRole("button", { name: "Bearbeiten" })).toBeInTheDocument();
  });

  it("removes a recipe after a confirmation and shows the list", async () => {
    const { folder, user } = await openBook();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Apfelkuchen" }));

    await user.click(screen.getByRole("button", { name: "Apfelkuchen löschen" }));

    expect(confirm).toHaveBeenCalledWith("Rezept „Apfelkuchen“ löschen?");
    expect(await screen.findByRole("heading", { name: "Alle Rezepte" })).toBeInTheDocument();
    expectTitles(["Linsensuppe", "Zucchini-Pasta"]);
    // The label of the removed recipe is no filter any more.
    expect(screen.queryByRole("button", { name: "Backen" })).not.toBeInTheDocument();
    expect((await savedRecipes(folder)).map((recipe) => recipe.id)).toEqual(["a1", "c3"]);
  });

  it("keeps the recipe when the user cancels the confirmation", async () => {
    const { user } = await openBook();
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await user.click(screen.getByRole("button", { name: "Apfelkuchen" }));

    await user.click(screen.getByRole("button", { name: "Apfelkuchen löschen" }));

    expect(screen.getByRole("heading", { level: 2, name: "Apfelkuchen" })).toBeInTheDocument();
  });
});

describe("RecipeBookView: check off while cooking", () => {
  it("checks off ingredients and steps with a tap on the row, saves and resets them", async () => {
    const { folder, user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    expect(screen.getByText("Zum Abhaken eine Zeile antippen.")).toBeInTheDocument();

    // A tap on the text of the row checks it off, not only a tap on the box.
    await user.click(screen.getByText("rote Linsen"));
    await user.click(screen.getByRole("checkbox", { name: "Zwiebel würfeln." }));

    expect(screen.getByRole("checkbox", { name: "200 g rote Linsen" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "1 Zwiebel" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Zwiebel würfeln." })).toBeChecked();
    expect(screen.getByText("2 von 5 abgehakt")).toBeInTheDocument();
    // The checks stay in this browser. The store waits 500 ms before a save: wait longer.
    // A change of the data would show "Speichert …" at once.
    expect(screen.getByRole("status")).toHaveTextContent("Gespeichert");
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(screen.getByRole("status")).toHaveTextContent("Gespeichert");
    expect(folder.files.get(FILE)?.text).toBe(fileText([SOUP, CAKE, PASTA]));

    await user.click(screen.getByText("rote Linsen"));
    expect(screen.getByText("1 von 5 abgehakt")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Zurücksetzen" }));

    expect(screen.getByText("Zum Abhaken eine Zeile antippen.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Zurücksetzen" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Zwiebel würfeln." })).not.toBeChecked();
  });

  it("shows the checks again after a reload", async () => {
    const first = await openBook();
    await first.user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await first.user.click(screen.getByText("Zwiebel", { exact: true }));
    await first.user.click(screen.getByText("Linsen 20 Minuten kochen."));

    // A reload: a new page with the same browser storage.
    first.unmount();
    window.history.replaceState(null, "", "/");
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));

    expect(screen.getByRole("checkbox", { name: "1 Zwiebel" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Linsen 20 Minuten kochen." })).toBeChecked();
    expect(screen.getByText("2 von 5 abgehakt")).toBeInTheDocument();
  });

  it("keeps the checks of unchanged lines after a change of the recipe", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByText("Salz"));
    await user.click(screen.getByText("Zwiebel", { exact: true }));

    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await user.clear(screen.getByLabelText("Zutaten"));
    await user.type(
      screen.getByLabelText("Zutaten"),
      "200 g rote Linsen{Enter}2 Zwiebeln{Enter}Salz",
    );
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    // "Salz" is the same line: its check stays. "2 Zwiebeln" is a new line.
    expect(screen.getByRole("checkbox", { name: "Salz" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "2 Zwiebeln" })).not.toBeChecked();
    expect(screen.getByText("1 von 5 abgehakt")).toBeInTheDocument();
  });
});

describe("RecipeBookView: steps in the form", () => {
  async function openForm() {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    return user;
  }

  it("shows each step in its own field with its number", async () => {
    await openForm();

    const group = within(screen.getByRole("group", { name: "Zubereitung" }));
    expect(group.getByLabelText("Schritt 1")).toHaveValue("Zwiebel würfeln.");
    expect(group.getByLabelText("Schritt 2")).toHaveValue("Linsen 20 Minuten kochen.");
  });

  it("adds a step with the button, and Backspace removes an empty step", async () => {
    const user = await openForm();

    await user.click(screen.getByRole("button", { name: "Schritt hinzufügen" }));
    expect(screen.getByLabelText("Schritt 3")).toHaveFocus();

    await user.keyboard("{Backspace}");

    expect(screen.queryByLabelText("Schritt 3")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Schritt 2")).toHaveFocus();
  });

  it("removes a step with its button and saves the rest", async () => {
    const { folder, user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));

    await user.click(screen.getByRole("button", { name: "Schritt 1 löschen" }));
    expect(screen.getByLabelText("Schritt 1")).toHaveValue("Linsen 20 Minuten kochen.");
    expect(screen.getByLabelText("Schritt 1")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Speichern" }));

    expect((await savedRecipes(folder))[0]?.steps).toEqual([
      { id: "s2", text: "Linsen 20 Minuten kochen." },
    ]);
  });

  it("makes one step per line of a pasted text", async () => {
    const user = await openForm();

    await user.click(screen.getByRole("button", { name: "Schritt hinzufügen" }));
    await user.paste("Abschmecken.\nServieren.");

    expect(screen.getByLabelText("Schritt 3")).toHaveValue("Abschmecken.");
    expect(screen.getByLabelText("Schritt 4")).toHaveValue("Servieren.");
    expect(screen.getByLabelText("Schritt 4")).toHaveFocus();
  });

  it("moves a step with the arrow keys on its grip, and saves the new order", async () => {
    const { folder, user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    const grip = () => screen.getByRole("button", { name: "Schritt 2 verschieben" });
    expect(grip()).toHaveAccessibleDescription(/Pfeiltaste/);

    await user.click(grip());
    await user.keyboard("{ArrowUp}");

    expect(screen.getByLabelText("Schritt 1")).toHaveValue("Linsen 20 Minuten kochen.");
    expect(screen.getByLabelText("Schritt 2")).toHaveValue("Zwiebel würfeln.");
    // The step keeps the focus on its grip, now with the name of its new place.
    expect(screen.getByRole("button", { name: "Schritt 1 verschieben" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect((await savedRecipes(folder))[0]?.steps.map((step) => step.text)).toEqual([
      "Linsen 20 Minuten kochen.",
      "Zwiebel würfeln.",
    ]);
  });

  it("shows no grip with only one step", async () => {
    const { user } = await openBook();

    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));

    expect(screen.queryByRole("button", { name: /verschieben/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Schritt hinzufügen" }));
    expect(screen.getAllByRole("button", { name: /verschieben/ })).toHaveLength(2);
  });

  it("deletes only a letter with Backspace in a step with text", async () => {
    const user = await openForm();

    await user.click(screen.getByLabelText("Schritt 1"));
    await user.keyboard("{Backspace}");

    expect(screen.getByLabelText("Schritt 1")).toHaveValue("Zwiebel würfeln");
    expect(screen.queryByLabelText("Schritt 3")).not.toBeInTheDocument();
  });
});

describe("RecipeBookView: labels in the form", () => {
  it("adds a new label with the button and takes the spelling of a known label", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    const add = screen.getByRole("button", { name: "Label hinzufügen" });
    expect(add).toBeDisabled();

    await user.type(screen.getByLabelText("Neues Label"), "Brot");
    await user.click(add);
    await user.type(screen.getByLabelText("Neues Label"), "VEGAN{Enter}");

    const group = within(screen.getByRole("group", { name: "Labels" }));
    expect(group.getByRole("button", { name: "Brot" })).toHaveAttribute("aria-pressed", "true");
    expect(group.getByRole("button", { name: "vegan" })).toHaveAttribute("aria-pressed", "true");
    expect(group.getByRole("button", { name: "Backen" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByLabelText("Neues Label")).toHaveValue("");
    // Enter in the label field does not save the form.
    expect(screen.getByRole("heading", { name: "Neues Rezept" })).toBeInTheDocument();
  });
});

describe("RecipeBookView: the open form over a reload", () => {
  /** A reload: a new page with the same browser history. */
  async function reload(unmount: () => void) {
    unmount();
    return openBook();
  }

  it("keeps a new recipe that the user started", async () => {
    const first = await openBook();
    await first.user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await first.user.type(screen.getByLabelText("Name"), "Brot");
    await first.user.type(screen.getByLabelText("Zutaten"), "500 g Mehl");
    await first.user.type(screen.getByLabelText("Schritt 1"), "Kneten.");

    const { folder, user } = await reload(first.unmount);

    expect(screen.getByRole("heading", { name: "Neues Rezept" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Brot");
    expect(screen.getByLabelText("Zutaten")).toHaveValue("500 g Mehl");
    expect(screen.getByLabelText("Schritt 1")).toHaveValue("Kneten.");
    // Nothing is in the data file before "Speichern".
    expect(folder.files.get(FILE)?.text).not.toContain("Brot");

    await user.click(screen.getByRole("button", { name: "Speichern" }));
    expect(screen.getByRole("heading", { level: 2, name: "Brot" })).toBeInTheDocument();
  });

  it("keeps the changes of a recipe in its form, and a cancel shows the recipe as before", async () => {
    const first = await openBook();
    await first.user.click(screen.getByRole("button", { name: "Linsensuppe" }));
    await first.user.click(screen.getByRole("button", { name: "Bearbeiten" }));
    await first.user.type(screen.getByLabelText("Name"), " scharf");

    const second = await reload(first.unmount);

    expect(screen.getByRole("heading", { name: "Rezept bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Linsensuppe scharf");

    await second.user.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("heading", { level: 2, name: "Linsensuppe" })).toHaveFocus();

    // The form is closed: a reload shows the recipe.
    await reload(second.unmount);
    expect(screen.getByRole("heading", { level: 2, name: "Linsensuppe" })).toBeInTheDocument();
  });

  it("keeps the form after back and forward", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await user.type(screen.getByLabelText("Name"), "Tee");
    // The history gets the form at most every 300 ms.
    await new Promise((resolve) => setTimeout(resolve, 400));

    act(() => {
      window.history.back();
    });
    await screen.findByRole("heading", { name: "Alle Rezepte" });
    act(() => {
      window.history.forward();
    });

    expect(await screen.findByLabelText("Name")).toHaveValue("Tee");
  });

  it("shows no cancelled form after a cancel and forward", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await user.type(screen.getByLabelText("Name"), "Tee");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));
    await screen.findByRole("heading", { name: "Alle Rezepte" });

    act(() => {
      window.history.forward();
    });

    expect(await screen.findByLabelText("Name")).toHaveValue("");
  });

  it("starts a new recipe empty after a form that the user left", async () => {
    const { user } = await openBook();
    await user.click(screen.getByRole("button", { name: "Neues Rezept" }));
    await user.type(screen.getByLabelText("Name"), "Tee");
    await user.click(screen.getByRole("button", { name: "Abbrechen" }));

    await user.click(await screen.findByRole("button", { name: "Neues Rezept" }));

    expect(screen.getByLabelText("Name")).toHaveValue("");
  });
});
