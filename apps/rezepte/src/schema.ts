import { AiSettingsButton } from "@pocket-apps/core/ai";
import { createDataFileStore, defineDataSchema } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The units of an ingredient. Only German units: no cups, no ounces. */
export const UNITS = [
  "g",
  "kg",
  "ml",
  "l",
  "EL",
  "TL",
  "Prise",
  "Stück",
  "Bund",
  "Packung",
  "Dose",
] as const;

const ingredientSchema = z.object({
  id: z.string().min(1),
  /** For example 200 in "200 g Mehl". `null`: no amount, for example "Salz nach Geschmack". */
  amount: z.number().positive().nullable(),
  /** `null`: no unit, for example "2 Eier". */
  unit: z.enum(UNITS).nullable(),
  name: z.string().min(1),
});

const stepSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
});

const recipeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  /** The number of servings. `null`: not known. */
  servings: z.int().positive().nullable(),
  /** The time to cook in minutes. `null`: not known. */
  minutes: z.int().positive().nullable(),
  /** Free labels, for example "vegetarisch" or "schnell". */
  labels: z.array(z.string().min(1)),
  ingredients: z.array(ingredientSchema),
  /** The steps in order. */
  steps: z.array(stepSchema),
  notes: z.string(),
});

const recipeBookSchema = z.object({
  /** The screen sorts the recipes by title. The order of the array has no meaning. */
  recipes: z.array(recipeSchema),
});

export type Unit = (typeof UNITS)[number];
export type Ingredient = z.infer<typeof ingredientSchema>;
export type Step = z.infer<typeof stepSchema>;
export type Recipe = z.infer<typeof recipeSchema>;
export type RecipeBook = z.infer<typeof recipeBookSchema>;

export const schema = defineDataSchema<RecipeBook>({
  app: "rezepte",
  validate: recipeBookSchema,
  initial: () => ({ recipes: [] }),
  // Version 1 has no migrations. Append new ones at the end. Never change old ones.
  migrations: [],
});

export const { DataFileProvider, useDataFile } = createDataFileStore(schema, {
  app: __POCKET_APP__,
  headerButton: AiSettingsButton,
});
