// The form of a recipe: texts that the user types, and the recipe that they give.
import { formatIngredient, parseIngredient } from "./ingredients.ts";
import { emptyStep } from "./draft-steps.ts";
import { newId } from "./recipes.ts";
import type { Recipe, Step } from "./schema.ts";
import { cleanText } from "./text.ts";

/** What the form of a recipe holds while the user types. */
export type RecipeDraft = {
  title: string;
  /** Only digits. Empty: not known. */
  servings: string;
  /** Only digits. Empty: not known. */
  minutes: string;
  labels: string[];
  /** One ingredient per line, for example "200 g Mehl". */
  ingredients: string;
  /** One field per step. The form always has one step at least. */
  steps: Step[];
  notes: string;
};

/** The form of a new recipe: all empty, with one empty step. */
export function emptyDraft(): RecipeDraft {
  return {
    title: "",
    servings: "",
    minutes: "",
    labels: [],
    ingredients: "",
    steps: [emptyStep()],
    notes: "",
  };
}

export function toDraft(recipe: Recipe): RecipeDraft {
  return {
    title: recipe.title,
    servings: recipe.servings === null ? "" : String(recipe.servings),
    minutes: recipe.minutes === null ? "" : String(recipe.minutes),
    labels: recipe.labels,
    ingredients: recipe.ingredients.map(formatIngredient).join("\n"),
    steps: recipe.steps.length === 0 ? [emptyStep()] : recipe.steps,
    notes: recipe.notes,
  };
}

/** Keeps only the digits of an input, for example for the servings. */
export function digitsOnly(text: string): string {
  return text.replace(/\D/g, "");
}

/**
 * The recipe of the form, with the ID `id`. `null` if the title is empty. Empty steps go away.
 * An ingredient line that `earlier` (the recipe before the change) has too keeps its ID: then its
 * check mark stays. The steps keep their IDs from the form.
 */
export function fromDraft(draft: RecipeDraft, id: string, earlier: Recipe | null): Recipe | null {
  const title = cleanText(draft.title);
  if (title === "") return null;
  const ingredientId = idTaker(earlier?.ingredients ?? [], formatIngredient);
  return {
    id,
    title,
    servings: wholeNumber(draft.servings),
    minutes: wholeNumber(draft.minutes),
    labels: draft.labels,
    ingredients: lines(draft.ingredients).flatMap((line) => {
      const ingredient = parseIngredient(line);
      return ingredient ? [{ id: ingredientId(formatIngredient(ingredient)), ...ingredient }] : [];
    }),
    steps: draft.steps
      .map((step) => ({ id: step.id, text: step.text.trim() }))
      .filter((step) => step.text !== ""),
    notes: draft.notes.trim(),
  };
}

/**
 * Gives the ID of an earlier ingredient with the same text, else a new ID. Each earlier ID only
 * once: two equal lines keep two IDs.
 */
function idTaker<T extends { id: string }>(
  items: readonly T[],
  textOf: (item: T) => string,
): (text: string) => string {
  const ids = new Map<string, string[]>();
  for (const item of items) ids.set(textOf(item), [...(ids.get(textOf(item)) ?? []), item.id]);
  return (text) => ids.get(text)?.shift() ?? newId();
}

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** "4" → 4. Empty, 0 or not a number → `null`. */
function wholeNumber(text: string): number | null {
  const value = Number.parseInt(digitsOnly(text), 10);
  return Number.isInteger(value) && value > 0 ? value : null;
}
