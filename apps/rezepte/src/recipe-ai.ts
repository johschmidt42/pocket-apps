// The logic of "Rezept mit KI ausfüllen": the shape of the AI answer, the instructions for the AI and
// the form that the answer gives. The dialog is in ai-recipe-dialog.tsx.
import { isOneOf } from "@pocket-apps/core/one-of";
import { z } from "zod";
import { newId } from "@pocket-apps/core/new-id";
import { formatIngredient } from "./ingredients.ts";
import { emptyDraft, type RecipeDraft } from "./recipe-draft.ts";
import { addLabel } from "./recipes.ts";
import { UNITS } from "./schema.ts";
import { cleanText } from "./text.ts";

// The schema has no limits such as `.min()` or `.positive()`: not all providers accept them in
// the JSON schema of the answer. `draftFromAnswer()` checks the values.
const aiRecipeSchema = z.object({
  title: z.string().describe("The name of the dish, in German."),
  servings: z.number().int().nullable().describe("The number of servings. null: not given."),
  minutes: z
    .number()
    .int()
    .nullable()
    .describe("The total time in minutes. null: not given. Do not guess."),
  labels: z.array(z.string()).describe("0 to 3 short German labels, for example vegetarisch."),
  ingredients: z.array(
    z.object({
      amount: z.number().nullable().describe("For example 200 in 200 g. null: no amount."),
      unit: z.enum(UNITS).nullable().describe("null: no unit, for example 2 Eier."),
      name: z.string().describe("The ingredient in German, for example rote Linsen."),
    }),
  ),
  steps: z.array(z.string()).describe("The steps in order. One short German step per item."),
  notes: z
    .string()
    .nullable()
    .describe("Tips or serving ideas from the source, in German. null: none."),
});

export const aiAnswerSchema = z.object({
  status: z.enum(["recipe", "no_recipe"]),
  message: z
    .string()
    .nullable()
    .describe("Only for no_recipe: a short German sentence that says why. Else null."),
  recipe: aiRecipeSchema.nullable().describe("Only for recipe. Else null."),
});

export type AiAnswer = z.infer<typeof aiAnswerSchema>;
export type AiRecipe = z.infer<typeof aiRecipeSchema>;

/** The instructions for the AI. `knownLabels` are the labels that the user has already. */
export function buildInstructions(knownLabels: readonly string[]): string {
  const labels =
    knownLabels.length === 0
      ? "The user has no labels yet."
      : `Prefer these labels of the user when they fit: ${knownLabels.join(", ")}.`;
  return [
    "You read one cooking recipe from the text, the photos and the PDF file of the user, and give it back as data for a recipe app.",
    "If the source has several recipes, take the one that the text of the user names. If the text names none, take the first one.",
    "Write everything in German. Translate a recipe in another language. Keep the words of a German source: do not rephrase them.",
    "Take only what the source says. Do not invent ingredients, steps, a time or servings.",
    `Units: use only ${UNITS.join(", ")}, or no unit. Convert units of other countries: 1 cup = 240 ml (or grams for flour, sugar and similar, if you know the weight), 1 oz = 28 g, 1 lb = 454 g, 1 fl oz = 30 ml, tbsp = EL, tsp = TL, pinch = Prise. Round to a useful amount. "Stück" only when the source says piece; else no unit, for example 2 Eier.`,
    "A German measure that is not in the list (for example Zehe, Becher, Scheibe, Handvoll, Msp., Würfel, Glas, Tasse) stays as it is: keep the amount, use no unit, and put the word into the name, for example 2 Knoblauchzehen or 1 Becher Sahne. Do not change it into grams.",
    'An ingredient without an amount (for example "Salz nach Geschmack") has amount null and unit null. Keep additions such as "nach Geschmack", "optional" or "zum Bestreuen" in the name. A range such as 2-3 gets the higher number; this applies also to the time and the servings.',
    "Steps: one action or a few short actions per step, in the order of the source, in the imperative. Split a long paragraph into steps. Leave out the ingredient list from the steps.",
    `Labels: 0 to 3 short German labels, written as in German (nouns with a capital letter), for example vegetarisch, vegan, schnell, Suppe, Backen. ${labels}`,
    "Notes: tips, variations or serving ideas from the source. null if there are none.",
    'If the input has no recipe, give status "no_recipe" and a short German message. Else status "recipe" and message null.',
  ].join("\n");
}

/** The units that read as a word without an amount, for example "Prise Salz". */
const WORD_UNITS = ["Prise", "Bund", "Packung", "Dose"] as const;

/** More labels than this make the filter of the list long. The instructions ask for 0 to 3. */
const MAX_LABELS = 3;

/**
 * The form of a new recipe from the answer of the AI. It drops empty lines and values that make
 * no sense (for example 0 servings), takes the spelling of a label that the user has already, and
 * keeps at most 3 labels.
 */
export function draftFromAnswer(recipe: AiRecipe, knownLabels: readonly string[]): RecipeDraft {
  const draft = emptyDraft();
  const steps = recipe.steps
    .map((text) => cleanText(text))
    .filter((text) => text !== "")
    .map((text) => ({ id: newId(), text }));
  return {
    ...draft,
    title: cleanText(recipe.title),
    servings: positiveText(recipe.servings),
    minutes: positiveText(recipe.minutes),
    labels: recipe.labels
      .reduce<string[]>((labels, label) => addLabel(labels, label, knownLabels), [])
      .slice(0, MAX_LABELS),
    ingredients: recipe.ingredients
      .flatMap((item) => {
        const name = cleanText(item.name);
        if (name === "") return [];
        const amount = item.amount !== null && item.amount > 0 ? item.amount : null;
        if (amount !== null) return [formatIngredient({ amount, unit: item.unit, name })];
        // Without an amount, a unit that is a word stays in the name ("Prise Salz"). "g Butter"
        // or "EL Öl" would make no sense: only the name stays.
        const word =
          item.amount === null && item.unit !== null && isOneOf(WORD_UNITS, item.unit)
            ? item.unit
            : null;
        return [word === null ? name : `${word} ${name}`];
      })
      .join("\n"),
    steps: steps.length === 0 ? draft.steps : steps,
    // Only trim: the notes keep their line breaks.
    notes: recipe.notes === null ? "" : recipe.notes.trim(),
  };
}

function positiveText(value: number | null): string {
  return value !== null && Number.isInteger(value) && value > 0 ? String(value) : "";
}
