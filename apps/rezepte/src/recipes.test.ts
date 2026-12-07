import { describe, expect, it } from "vitest";
import {
  addLabel,
  allLabels,
  checkProgress,
  filterRecipes,
  formatMinutes,
  formatServings,
  newId,
  removeRecipe,
  saveRecipe,
  setNotes,
  sortByTitle,
} from "./recipes.ts";
import type { Recipe, RecipeBook } from "./schema.ts";

function recipe(id: string, title: string, changes: Partial<Recipe> = {}): Recipe {
  return {
    id,
    title,
    servings: null,
    minutes: null,
    labels: [],
    ingredients: [],
    steps: [],
    notes: "",
    ...changes,
  };
}

const soup = recipe("a", "Linsensuppe", {
  labels: ["vegan", "Suppe"],
  ingredients: [{ id: "i1", amount: 200, unit: "g", name: "rote Linsen" }],
});
const cake = recipe("b", "apfelkuchen", { labels: ["Backen"] });
const pasta = recipe("c", "Zucchini-Pasta", {
  labels: ["Vegan", "schnell"],
  ingredients: [{ id: "i2", amount: 1, unit: null, name: "Zucchini" }],
});
const book: RecipeBook = { recipes: [soup, cake, pasta] };

const titles = (recipes: readonly Recipe[]) => recipes.map((item) => item.title);

describe("newId", () => {
  it("returns a 16-digit hex ID, different each time", () => {
    expect(newId()).toMatch(/^[0-9a-f]{16}$/);
    expect(newId()).not.toBe(newId());
  });
});

describe("sortByTitle", () => {
  it("sorts from A to Z without regard to case", () => {
    expect(titles(sortByTitle(book.recipes))).toEqual([
      "apfelkuchen",
      "Linsensuppe",
      "Zucchini-Pasta",
    ]);
  });
});

describe("allLabels", () => {
  it("gives each label once, in its first spelling, from A to Z", () => {
    expect(allLabels(book.recipes)).toEqual(["Backen", "schnell", "Suppe", "vegan"]);
  });
});

describe("addLabel", () => {
  it("adds a trimmed label", () => {
    expect(addLabel(["Suppe"], "  schnell   und gut ", [])).toEqual(["Suppe", "schnell und gut"]);
  });

  it("takes the spelling of a known label", () => {
    expect(addLabel([], "VEGAN", ["vegan"])).toEqual(["vegan"]);
  });

  it("ignores an empty label and a label that the list has", () => {
    expect(addLabel(["Suppe"], "  ", [])).toEqual(["Suppe"]);
    expect(addLabel(["Suppe"], "suppe", [])).toEqual(["Suppe"]);
  });
});

describe("filterRecipes", () => {
  it("finds the title and the ingredients, without regard to case", () => {
    expect(titles(filterRecipes(book.recipes, "LINSEN", []))).toEqual(["Linsensuppe"]);
    expect(titles(filterRecipes(book.recipes, "zucchini", []))).toEqual(["Zucchini-Pasta"]);
    expect(titles(filterRecipes(book.recipes, "rote suppe", []))).toEqual(["Linsensuppe"]);
  });

  it("keeps only recipes with all chosen labels, without regard to case", () => {
    expect(titles(filterRecipes(book.recipes, "", ["vegan"]))).toEqual([
      "Linsensuppe",
      "Zucchini-Pasta",
    ]);
    expect(titles(filterRecipes(book.recipes, "", ["vegan", "schnell"]))).toEqual([
      "Zucchini-Pasta",
    ]);
  });

  it("gives all recipes without a search and a filter", () => {
    expect(filterRecipes(book.recipes, "  ", [])).toHaveLength(3);
  });
});

describe("saveRecipe, removeRecipe, setNotes", () => {
  it("adds a new recipe at the end", () => {
    expect(titles(saveRecipe(book, recipe("d", "Tee")).recipes)).toEqual([
      "Linsensuppe",
      "apfelkuchen",
      "Zucchini-Pasta",
      "Tee",
    ]);
  });

  it("replaces a recipe with the same ID in its place", () => {
    const result = saveRecipe(book, recipe("b", "Apfelkuchen"));
    expect(titles(result.recipes)).toEqual(["Linsensuppe", "Apfelkuchen", "Zucchini-Pasta"]);
    expect(result.recipes[0]).toBe(soup);
  });

  it("removes a recipe", () => {
    expect(titles(removeRecipe(book, "a").recipes)).toEqual(["apfelkuchen", "Zucchini-Pasta"]);
  });

  it("changes only the notes of one recipe", () => {
    const result = setNotes(book, "c", "Mehr Knoblauch");
    expect(result.recipes[2]?.notes).toBe("Mehr Knoblauch");
    expect(result.recipes[0]).toBe(soup);
  });
});

describe("checkProgress", () => {
  it("counts only the checks of items that the recipe still has", () => {
    const recipe = { ...soup, steps: [{ id: "s1", text: "Kochen." }] };
    expect(checkProgress(recipe, ["i1", "old"])).toEqual({ done: 1, total: 2 });
    expect(checkProgress(recipe, [])).toEqual({ done: 0, total: 2 });
  });
});

describe("formatMinutes", () => {
  it.each([
    [45, "45 Min."],
    [60, "1 Std."],
    [90, "1 Std. 30 Min."],
    [150, "2 Std. 30 Min."],
  ])("shows %d as %s", (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });
});

describe("formatServings", () => {
  it("uses the singular for one serving", () => {
    expect(formatServings(1)).toBe("1 Portion");
    expect(formatServings(4)).toBe("4 Portionen");
  });
});
