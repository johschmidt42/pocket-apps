// The logic of "Frag die KI" in the recipes: the role of the AI, the recipe as context and the
// first questions. The dialog is in recipe-chat-dialog.tsx, the chat is `AiChatDialog` of core.
import { formatIngredient } from "./ingredients.ts";
import type { Recipe } from "./schema.ts";

/** Who the AI is in "Frag die KI", and the rules of the topic. The chat adds the rules of the answer. */
export const RECIPE_ROLE = [
  "You are a friendly, experienced cook in the recipe app of the user. The user asks about one",
  "recipe. The first message has the recipe and the question.",
  "",
  "Rules of the topic:",
  "- Use German units (g, kg, ml, l, EL, TL, Prise, Stück). No cups, no ounces.",
  "- When you change the number of servings, give each changed amount. Round to amounts that",
  "  a cook can measure, for example 1 Ei, not 0,8 Eier.",
  "- For a substitute, say how the taste or the texture changes.",
  "- For food safety (raw meat, eggs, fish, leftovers), follow the usual guidelines. For an",
  "  allergy, tell the user to check the labels of the products.",
].join("\n");

/** The recipe as text for the AI. The notes of the user are in it: they can help. */
export function recipeContext(recipe: Recipe): string {
  return [
    `Recipe: ${recipe.title}`,
    ...(recipe.servings === null ? [] : [`Servings: ${String(recipe.servings)}`]),
    ...(recipe.minutes === null ? [] : [`Time: ${String(recipe.minutes)} minutes`]),
    ...(recipe.labels.length === 0 ? [] : [`Labels: ${recipe.labels.join(", ")}`]),
    "",
    "Ingredients:",
    ...(recipe.ingredients.length === 0
      ? ["(none)"]
      : recipe.ingredients.map((ingredient) => `- ${formatIngredient(ingredient)}`)),
    "",
    "Steps:",
    ...(recipe.steps.length === 0
      ? ["(none)"]
      : recipe.steps.map((step, index) => `${String(index + 1)}. ${step.text}`)),
    ...(recipe.notes.trim() === "" ? [] : ["", `Notes of the user: ${recipe.notes.trim()}`]),
  ].join("\n");
}

/**
 * Questions that the user can tap before the first message. The question about servings needs the
 * servings of the recipe: without them, the AI cannot scale the amounts.
 */
export function recipeQuestions(recipe: Recipe): string[] {
  const servings = recipe.servings === 2 ? 4 : 2;
  return [
    "Womit kann ich eine Zutat ersetzen?",
    ...(recipe.servings === null
      ? []
      : [`Wie rechne ich das Rezept auf ${String(servings)} Portionen um?`]),
    "Was kann ich vorbereiten?",
    "Was passt als Beilage dazu?",
  ];
}
