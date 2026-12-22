// German texts for days, months and quantities.

import { formatEuro } from "@pocket-apps/core/euro";
import type { Item } from "./schema.ts";

export const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
] as const;

const dayFormat = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

/** "2022-12-09" → "Fr., 09.12.2022". */
export function formatDay(day: string): string {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}

/** The name of a month from 1 to 12. */
export function monthName(month: number): string {
  return MONTHS[month - 1] ?? "";
}

/** "1 Einkauf", "3 Einkäufe". */
export function countText(count: number): string {
  return count === 1 ? "1 Einkauf" : `${String(count)} Einkäufe`;
}

const quantityFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 3 });

/** "2 ×" or "0,532 kg". */
export function formatQuantity(item: Pick<Item, "quantity" | "unit">): string {
  const quantity = quantityFormat.format(item.quantity);
  return item.unit === "kg" ? `${quantity} kg` : `${quantity} ×`;
}

/** The quantity with the price of one: "2 × 1,49 €", "0,532 kg × 1,99 €". `null` for one piece. */
export function unitPriceText(item: Item): string | null {
  if (item.unit === "piece" && item.quantity === 1) return null;
  const price = formatEuro(Math.round(item.amountCents / item.quantity));
  return item.unit === "kg"
    ? `${formatQuantity(item)} × ${price}`
    : `${formatQuantity(item)} ${price}`;
}

/** The number of notes: "1 Hinweis", "3 Hinweise". */
export function notesText(count: number): string {
  return count === 1 ? "1 Hinweis" : `${String(count)} Hinweise`;
}
