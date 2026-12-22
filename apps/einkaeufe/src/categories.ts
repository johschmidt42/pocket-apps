import type { Category } from "./schema.ts";

export type CategoryInfo = {
  /** The German name. */
  label: string;
  /** What belongs to it, in English, for the AI. */
  hint: string;
  /** The class of the colored dot. */
  dot: string;
  /** The class of the bar (SVG). */
  bar: string;
};

/** The name and the fixed chart color of each category. */
export const CATEGORY_INFO: Record<Category, CategoryInfo> = {
  produce: {
    label: "Obst & Gemüse",
    hint: "fresh fruit, vegetables, salad, fresh herbs",
    dot: "bg-chart-1",
    bar: "fill-chart-1",
  },
  dairy: {
    label: "Milchprodukte & Eier",
    hint: "milk, cheese, yoghurt, butter, eggs, also the plant-based versions",
    dot: "bg-chart-2",
    bar: "fill-chart-2",
  },
  meat: {
    label: "Fleisch & Fisch",
    hint: "meat, sausage, fish, also canned fish and the plant-based versions",
    dot: "bg-chart-3",
    bar: "fill-chart-3",
  },
  pantry: {
    label: "Brot & Vorräte",
    hint: "bread, rolls, pasta, rice, flour, canned food, sauces, spices, oil, cereals",
    dot: "bg-chart-4",
    bar: "fill-chart-4",
  },
  frozen: {
    label: "Tiefkühl & Fertiges",
    hint: "frozen food, ice cream, frozen pizza, ready meals",
    dot: "bg-chart-5",
    bar: "fill-chart-5",
  },
  sweets: {
    label: "Süßes & Snacks",
    hint: "chocolate, sweets, cookies, chips, nuts",
    dot: "bg-chart-6",
    bar: "fill-chart-6",
  },
  drinks: {
    label: "Getränke",
    hint: "water, juice, soft drinks, coffee, tea, beer, wine",
    dot: "bg-chart-7",
    bar: "fill-chart-7",
  },
  household: {
    label: "Drogerie & Haushalt",
    hint: "cosmetics, tissues, cleaning, kitchen things, pet food",
    dot: "bg-chart-8",
    bar: "fill-chart-8",
  },
  other: {
    label: "Sonstiges",
    hint: "bottle deposit (Pfand), bags, vouchers, flowers, all other things",
    dot: "bg-chart-other",
    bar: "fill-chart-other",
  },
};
