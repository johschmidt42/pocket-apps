// Lists of recipes and labels: sort, filter, add, change, remove.
import type { Recipe, RecipeBook } from "./schema.ts";
import { cleanText, countText } from "./text.ts";

/** A random ID. Works without a secure context, also under file://. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const collator = new Intl.Collator("de", { sensitivity: "base", numeric: true });

/** The recipes by title, from A to Z. */
export function sortByTitle(recipes: readonly Recipe[]): Recipe[] {
  return recipes.toSorted((a, b) => collator.compare(a.title, b.title));
}

function sameText(a: string, b: string): boolean {
  return collator.compare(a, b) === 0;
}

/** All labels of all recipes, once each and from A to Z. */
export function allLabels(recipes: readonly Recipe[]): string[] {
  return uniqueLabels(recipes.flatMap((recipe) => recipe.labels));
}

/** The labels once each (the first spelling of each), from A to Z. */
export function uniqueLabels(labels: readonly string[]): string[] {
  const unique: string[] = [];
  for (const label of labels) {
    if (!hasLabel(unique, label)) unique.push(label);
  }
  return unique.toSorted(collator.compare);
}

/**
 * Adds a label to a list. A label that the list has already (also in other case) does not come
 * again. If `known` has the label in other case, the list gets the spelling of `known`. Thus
 * "Vegan" and "vegan" stay one label.
 */
export function addLabel(labels: readonly string[], text: string, known: readonly string[]) {
  const label = cleanText(text);
  if (label === "" || labels.some((existing) => sameText(existing, label))) return [...labels];
  return [...labels, known.find((existing) => sameText(existing, label)) ?? label];
}

/** Removes the label from the list, also in other case. */
export function removeLabel(labels: readonly string[], label: string): string[] {
  return labels.filter((existing) => !sameText(existing, label));
}

/** True if the label is in the list, also in other case. */
export function hasLabel(labels: readonly string[], label: string): boolean {
  return labels.some((existing) => sameText(existing, label));
}

/**
 * The recipes that match the search and have all given labels. The search looks in the title
 * and in the names of the ingredients.
 */
export function filterRecipes(
  recipes: readonly Recipe[],
  search: string,
  labels: readonly string[],
): Recipe[] {
  const words = search.toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
  return recipes.filter((recipe) => {
    if (!labels.every((label) => hasLabel(recipe.labels, label))) return false;
    const text = [recipe.title, ...recipe.ingredients.map((item) => item.name)]
      .join(" ")
      .toLocaleLowerCase("de");
    return words.every((word) => text.includes(word));
  });
}

/** Adds the recipe, or replaces the recipe with the same ID. */
export function saveRecipe(book: RecipeBook, recipe: Recipe): RecipeBook {
  const exists = book.recipes.some((item) => item.id === recipe.id);
  return {
    ...book,
    recipes: exists
      ? book.recipes.map((item) => (item.id === recipe.id ? recipe : item))
      : [...book.recipes, recipe],
  };
}

export function removeRecipe(book: RecipeBook, id: string): RecipeBook {
  return { ...book, recipes: book.recipes.filter((recipe) => recipe.id !== id) };
}

export function setNotes(book: RecipeBook, id: string, notes: string): RecipeBook {
  return changeRecipe(book, id, (recipe) => ({ ...recipe, notes }));
}

function changeRecipe(book: RecipeBook, id: string, change: (recipe: Recipe) => Recipe) {
  return {
    ...book,
    recipes: book.recipes.map((recipe) => (recipe.id === id ? change(recipe) : recipe)),
  };
}

/**
 * How many ingredients and steps of the recipe are checked off, of how many. `checked` can hold
 * IDs that the recipe no longer has (after a change): they do not count.
 */
export function checkProgress(
  recipe: Recipe,
  checked: readonly string[],
): { done: number; total: number } {
  const items = [...recipe.ingredients, ...recipe.steps];
  return {
    done: items.filter((item) => checked.includes(item.id)).length,
    total: items.length,
  };
}

/** 45 → "45 Min.", 60 → "1 Std.", 90 → "1 Std. 30 Min." */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${String(rest)} Min.`;
  return rest === 0 ? `${String(hours)} Std.` : `${String(hours)} Std. ${String(rest)} Min.`;
}

/** 1 → "1 Portion", 4 → "4 Portionen". */
export function formatServings(servings: number): string {
  return countText(servings, "Portion", "Portionen");
}
