// German texts for days, accounts and numbers.

import type { AccountKind } from "./data-shape.ts";

export const KIND_LABELS: Record<AccountKind, string> = {
  giro: "Girokonto",
  savings: "Tagesgeld",
  fixed: "Festgeld",
  card: "Kreditkarte",
  other: "Anderes Konto",
  depot: "Depot",
};

/** "2024-02-02" → "02.02.2024". */
export function formatDay(day: string): string {
  return day.split("-").toReversed().join(".");
}

const monthFormat = new Intl.DateTimeFormat("de-DE", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2024-02-02" → "Februar 2024". */
export function formatMonth(day: string): string {
  return monthFormat.format(new Date(`${day}T00:00:00Z`));
}

/** True for the first and the last day of one month. */
function isWholeMonth(from: string, to: string): boolean {
  const nextDay = new Date(Date.parse(to) + 24 * 60 * 60 * 1000).toISOString();
  return (
    from.endsWith("-01") && from.slice(0, 7) === to.slice(0, 7) && nextDay.slice(8, 10) === "01"
  );
}

/**
 * The period of a statement, as short as possible: "August 2026" for a whole month,
 * "04.01. – 02.02.2024", "30.12.2023 – 31.01.2024", or one day for a statement without a start.
 */
export function formatPeriod({ from, to }: { from: string | null; to: string }): string {
  if (from === null || from === to) return formatDay(to);
  if (isWholeMonth(from, to)) return formatMonth(to);
  const start = from.slice(0, 4) === to.slice(0, 4) ? formatDay(from).slice(0, 6) : formatDay(from);
  return `${start} – ${formatDay(to)}`;
}

const sharesFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 6 });

/** 33.7943 → "33,7943". */
export function formatShares(shares: number): string {
  return sharesFormat.format(shares);
}

const priceFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 4,
});

/** 389.9 → "389,90 €". */
export function formatPrice(price: number): string {
  return priceFormat.format(price);
}

const signedFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  signDisplay: "exceptZero",
});

/** 350000 → "+3.500,00 €". */
export function formatSigned(cents: number): string {
  return signedFormat.format(cents / 100);
}

const axisFormat = new Intl.NumberFormat("de-DE", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** 350000 → "3500 €": short, for the axis of a chart. The space does not break. */
export function formatAxis(cents: number): string {
  return `${axisFormat.format(cents / 100)}\u00a0€`;
}

/** "1 Auszug", "3 Auszüge". */
export function countText(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}
