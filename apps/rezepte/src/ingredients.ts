// Ingredients as text lines, for example "200 g Mehl", and back.
import type { Ingredient, Unit } from "./schema.ts";
import { cleanText } from "./text.ts";

/** The words that the user can type for each unit, in lowercase. */
const UNIT_WORDS: readonly (readonly [Unit, readonly string[]])[] = [
  ["g", ["g", "gr", "gr.", "gramm"]],
  ["kg", ["kg", "kilo", "kilogramm"]],
  ["ml", ["ml", "milliliter"]],
  ["l", ["l", "liter"]],
  ["EL", ["el", "essl.", "esslöffel"]],
  ["TL", ["tl", "teel.", "teelöffel"]],
  ["Prise", ["prise", "prisen"]],
  ["Stück", ["stück", "stücke", "stk", "stk."]],
  ["Bund", ["bund"]],
  ["Packung", ["packung", "packungen", "pck", "pck.", "päckchen"]],
  ["Dose", ["dose", "dosen"]],
];

const UNIT_BY_WORD = new Map(
  UNIT_WORDS.flatMap(([unit, words]) => words.map((word) => [word, unit] as const)),
);

/** The plural of a unit after an amount above 1. The other units stay the same. */
const PLURALS: Partial<Record<Unit, string>> = {
  Prise: "Prisen",
  Packung: "Packungen",
  Dose: "Dosen",
};

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

/**
 * An amount at the start of a line: "200", "1,5", "1/2", "½", "1½", "1 ½" or "1 1/2". After the
 * amount comes a space, a letter or the end. Thus "2-3 Eier" has no amount.
 * Groups: 1 a whole number before a space, 2 and 3 a fraction with a slash, 4 a number,
 * 5 a fraction sign, 6 the rest of the line.
 */
const AMOUNT_LINE = /^(?:(\d+) )?(?:(\d+)\/(\d+)|(\d[\d.,]*)?([½¼¾])?)(?=\s|\p{L}|$)\s*(.*)$/u;

/** An ingredient without its ID. */
export type IngredientParts = Omit<Ingredient, "id">;

/**
 * Reads one line, for example "200 g Mehl" or "1 Prise Salz". The unit must come after an
 * amount. A word that is not a German unit stays in the name ("1 Tasse Mehl" → 1 × "Tasse
 * Mehl"). `null` for an empty line.
 */
export function parseIngredient(line: string): IngredientParts | null {
  const text = cleanText(line);
  if (text === "") return null;
  const match = AMOUNT_LINE.exec(text);
  const amount = match ? amountOf(match) : null;
  const rest = match?.[6] ?? "";
  if (amount === null || rest === "") return { amount: null, unit: null, name: text };

  const unitMatch = /^(\S+) (.+)$/.exec(rest);
  const unit = unitMatch ? UNIT_BY_WORD.get(unitMatch[1]?.toLowerCase() ?? "") : undefined;
  if (unitMatch && unit !== undefined) return { amount, unit, name: unitMatch[2] ?? "" };
  return { amount, unit: null, name: rest };
}

function amountOf(match: RegExpExecArray): number | null {
  const [, before, top, bottom, number, sign] = match;
  // Two numbers with a space, for example "200 300 g", are no amount.
  if (before !== undefined && number !== undefined) return null;
  const slash = top !== undefined && bottom !== undefined ? Number(top) / Number(bottom) : 0;
  const fraction = slash + (sign === undefined ? 0 : (FRACTIONS[sign] ?? 0));
  const whole = before ?? number;
  if (whole === undefined) return fraction === 0 ? null : positive(fraction);
  const value = germanNumber(whole);
  return value === null ? null : positive(value + fraction);
}

/** "1,5" and "1.5" → 1.5. A dot before three digits is a thousands dot: "1.000" → 1000. */
function germanNumber(text: string): number | null {
  const normalized = /^\d{1,3}(\.\d{3})+$/.test(text)
    ? text.replace(/\./g, "")
    : text.replace(",", ".");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function positive(value: number): number | null {
  return Number.isFinite(value) && value > 0 ? value : null;
}

/** 0.5 → "½", 1.5 → "1½", 2 → "2", 0.3 → "0,3". */
export function formatAmount(amount: number): string {
  const whole = Math.floor(amount);
  const rest = amount - whole;
  const fraction = Object.entries(FRACTIONS).find(([, value]) => Math.abs(value - rest) < 1e-9);
  if (fraction) return `${whole > 0 ? String(whole) : ""}${fraction[0]}`;
  return amount.toLocaleString("de-DE", { maximumFractionDigits: 2, useGrouping: false });
}

/** The amount and the unit, for example "200 g" or "2 Prisen". Empty without an amount. */
export function formatQuantity(ingredient: IngredientParts): string {
  const unit =
    ingredient.unit === null
      ? null
      : ingredient.amount !== null && ingredient.amount > 1
        ? (PLURALS[ingredient.unit] ?? ingredient.unit)
        : ingredient.unit;
  return [ingredient.amount === null ? null : formatAmount(ingredient.amount), unit]
    .filter((part) => part !== null)
    .join(" ");
}

/** The ingredient as one line. `parseIngredient()` reads it back. */
export function formatIngredient(ingredient: IngredientParts): string {
  const quantity = formatQuantity(ingredient);
  return quantity === "" ? ingredient.name : `${quantity} ${ingredient.name}`;
}
