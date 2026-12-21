// The receipts of a year: sums and the changes of the list.

import type { Category, Group, Receipt, ReceiptData } from "./schema.ts";

/** The chart colors in the order of the categories. Full class names for Tailwind. */
const CHART_COLORS = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
  "bg-chart-6",
  "bg-chart-7",
  "bg-chart-8",
] as const;

/** The color of "Sonstiges", and of each category after the eighth. */
const OTHER_COLOR = "bg-chart-other";

export type ColorClass = (typeof CHART_COLORS)[number] | typeof OTHER_COLOR;

/** The color class of the category at `index`. "Sonstiges" is always gray. */
export function categoryColor(category: Category, index: number): ColorClass {
  if (category.name.trim().toLowerCase() === "sonstiges") return OTHER_COLOR;
  return CHART_COLORS[index] ?? OTHER_COLOR;
}

/** The category of a line, with its color. `null`: the group has no such category. */
export function lineCategory(
  group: Group | undefined,
  categoryId: string,
): { category: Category; color: ColorClass } | null {
  const index = group?.categories.findIndex((category) => category.id === categoryId) ?? -1;
  const category = group?.categories[index];
  return category ? { category, color: categoryColor(category, index) } : null;
}

/** The year of a receipt, from its day. */
export function yearOf(receipt: Receipt): number {
  return Number(receipt.date.slice(0, 4));
}

/** The sum of the lines of a receipt, in cents. */
export function receiptSum(receipt: Receipt): number {
  return receipt.items.reduce((sum, item) => sum + item.amountCents, 0);
}

export type CategorySum = { category: Category; color: ColorClass; cents: number };

export type YearSummary = {
  /** The receipts of the group in the year, the newest first. */
  receipts: Receipt[];
  totalCents: number;
  /** All categories of the group, in their order, also those without a receipt. */
  categories: CategorySum[];
};

/** The receipts and the sums of one group in one year. */
export function yearSummary(data: ReceiptData, group: Group, year: number): YearSummary {
  const receipts = data.receipts
    .filter((receipt) => receipt.groupId === group.id && yearOf(receipt) === year)
    .toSorted((a, b) => b.date.localeCompare(a.date));
  const items = receipts.flatMap((receipt) => receipt.items);
  return {
    receipts,
    totalCents: items.reduce((sum, item) => sum + item.amountCents, 0),
    categories: group.categories.map((category, index) => ({
      category,
      color: categoryColor(category, index),
      cents: items
        .filter((item) => item.categoryId === category.id)
        .reduce((sum, item) => sum + item.amountCents, 0),
    })),
  };
}

/** The years to choose: the years of all receipts and this year, the newest first. */
export function yearsToChoose(data: ReceiptData, thisYear: number): number[] {
  const years = new Set([thisYear, ...data.receipts.map(yearOf)]);
  return [...years].toSorted((a, b) => b - a);
}

/** Adds a receipt, or replaces the receipt with the same ID. */
export function saveReceipt(data: ReceiptData, receipt: Receipt): ReceiptData {
  const exists = data.receipts.some((item) => item.id === receipt.id);
  return {
    ...data,
    receipts: exists
      ? data.receipts.map((item) => (item.id === receipt.id ? receipt : item))
      : [...data.receipts, receipt],
  };
}

export function removeReceipt(data: ReceiptData, id: string): ReceiptData {
  return { ...data, receipts: data.receipts.filter((receipt) => receipt.id !== id) };
}

/** The names of the photos of the lines of a receipt. */
export function photosOf(receipt: Receipt): string[] {
  return [...receipt.items, ...receipt.skipped].flatMap((line) =>
    line.photo === null ? [] : [line.photo],
  );
}

/** The photos of `old` that `saved` no longer has: the app removes their files. */
export function photosGone(old: Receipt, saved: Receipt): string[] {
  const kept = new Set(photosOf(saved));
  return photosOf(old).filter((name) => !kept.has(name));
}

/** Gives the line `lineId` of the receipt `receiptId` a photo, or `null` for no photo. */
export function setLinePhoto(
  data: ReceiptData,
  receiptId: string,
  lineId: string,
  photo: string | null,
): ReceiptData {
  const change = <T extends { id: string; photo: string | null }>(line: T): T =>
    line.id === lineId ? { ...line, photo } : line;
  return {
    ...data,
    receipts: data.receipts.map((receipt) =>
      receipt.id === receiptId
        ? { ...receipt, items: receipt.items.map(change), skipped: receipt.skipped.map(change) }
        : receipt,
    ),
  };
}

/** The photo of the line `lineId` of a receipt, or `null`. */
export function linePhoto(receipt: Receipt, lineId: string): string | null {
  return [...receipt.items, ...receipt.skipped].find((line) => line.id === lineId)?.photo ?? null;
}
