// Amounts in euros. The apps keep them in cents.

import { parseNumber } from "../numbers.ts";

/** The largest amount, in cents: 10 million euros. */
export const MAX_CENTS = 1_000_000_000;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/** Formats cents as euros: 123456 → "1.234,56 €". */
export function formatEuro(cents: number): string {
  return euro.format(cents / 100);
}

/**
 * Reads a euro amount from a German input ("1.234,56", "-5" for a discount). Returns cents, or
 * `null` for a wrong input or an amount above 10 million euros.
 */
export function parseEuro(text: string): number | null {
  const value = parseNumber(text.replace("€", ""));
  if (value === null) return null;
  const cents = Math.round(value * 100);
  return Math.abs(cents) <= MAX_CENTS ? cents : null;
}

/** Formats cents for an input field: 123456 → "1234,56", 5000 → "50", -250 → "-2,50". */
export function centsToInput(cents: number): string {
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2).replace(".", ",");
}
