// German texts for days, months, shares and prices.

import type { Kind } from "./schema.ts";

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

export const KIND_LABELS: Record<Kind, string> = { buy: "Kauf", sell: "Verkauf" };

const dayFormat = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

/** "2025-01-20" → "Mo., 20.01.2025". */
export function formatDay(day: string): string {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}

/** "2025-01" → "Januar 2025". */
export function formatMonth(month: string): string {
  return `${MONTHS[Number(month.slice(5, 7)) - 1] ?? ""} ${month.slice(0, 4)}`;
}

const sharesFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 6 });

/** The number of shares without a word: 2.4691 → "2,4691". */
export function formatNumber(shares: number): string {
  return sharesFormat.format(shares);
}

/** 2.4691 → "2,4691 Anteile", 1 → "1 Anteil". */
export function formatShares(shares: number): string {
  return `${formatNumber(shares)} ${shares === 1 ? "Anteil" : "Anteile"}`;
}

const priceFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 4,
});

/** The price of one share, in euros: 500.3 → "500,30 €", 98.1234 → "98,1234 €". */
export function formatPrice(price: number): string {
  return priceFormat.format(price);
}

/** "1 Order", "3 Orders". */
export function ordersText(count: number): string {
  return count === 1 ? "1 Order" : `${String(count)} Orders`;
}

/** "1 Kauf", "3 Käufe", "1 Verkauf", "3 Verkäufe". */
export function kindText(kind: Kind, count: number): string {
  if (count === 1) return `1 ${KIND_LABELS[kind]}`;
  return `${String(count)} ${kind === "buy" ? "Käufe" : "Verkäufe"}`;
}

/** The id of the heading of a month ("2025-01"). The timeline moves the focus to it. */
export function monthHeadingId(month: string): string {
  return `month-${month}`;
}
