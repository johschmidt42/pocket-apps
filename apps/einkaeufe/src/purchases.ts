// The purchases of a period: sums, products and the changes of the list.

import {
  CATEGORIES,
  type Category,
  type Item,
  type Purchase,
  type PurchaseData,
} from "./data-shape.ts";

/** What the main page shows: a year or one month of it, of all stores or of one. */
export type Period = {
  year: number;
  /** 1 to 12, or `null` for the whole year. */
  month: number | null;
  /** The key of a store (`storeKey()`), or `null` for all stores. */
  store: string | null;
};

/** "Edeka" and "EDEKA " are the same store. */
export function storeKey(store: string): string {
  return store.trim().toLowerCase();
}

export function yearOf(purchase: Pick<Purchase, "date">): number {
  return Number(purchase.date.slice(0, 4));
}

/** The month from 1 to 12. */
export function monthOf(purchase: Pick<Purchase, "date">): number {
  return Number(purchase.date.slice(5, 7));
}

function sumOf(items: readonly Item[]): number {
  return items.reduce((sum, item) => sum + item.amountCents, 0);
}

/** The amount of a purchase, in cents: the sum of its items. Thus all sums of the app fit. */
export function amountOf(purchase: Pick<Purchase, "items">): number {
  return sumOf(purchase.items);
}

/** The sum of several purchases, in cents. */
export function totalOf(purchases: readonly Purchase[]): number {
  return purchases.reduce((sum, purchase) => sum + amountOf(purchase), 0);
}

/** The day and the time as a text that sorts. A purchase without a time comes first on its day. */
function moment(purchase: Purchase): string {
  return `${purchase.date} ${purchase.time ?? ""}`;
}

/** The purchases of a period, the newest first. */
export function purchasesIn(data: PurchaseData, period: Period): Purchase[] {
  return data.purchases
    .filter(
      (purchase) =>
        yearOf(purchase) === period.year &&
        (period.month === null || monthOf(purchase) === period.month) &&
        (period.store === null || storeKey(purchase.store) === period.store),
    )
    .toSorted((a, b) => moment(b).localeCompare(moment(a)));
}

/** The stores of all purchases by name. The first spelling of a name counts. */
export function storesOf(data: PurchaseData): { key: string; name: string }[] {
  const names = new Map<string, string>();
  for (const purchase of data.purchases) {
    const key = storeKey(purchase.store);
    if (!names.has(key)) names.set(key, purchase.store.trim());
  }
  return [...names]
    .map(([key, name]) => ({ key, name }))
    .toSorted((a, b) => a.name.localeCompare(b.name, "de"));
}

/** The years with purchases and this year, the newest first. */
export function yearsToChoose(data: PurchaseData, thisYear: number): number[] {
  return [...new Set([thisYear, ...data.purchases.map(yearOf)])].toSorted((a, b) => b - a);
}

/** The year of the newest purchase: the main page starts there. No purchase: this year. */
export function startYear(data: PurchaseData, thisYear: number): number {
  return data.purchases.length === 0 ? thisYear : Math.max(...data.purchases.map(yearOf));
}

export type MonthGroup = { month: number; purchases: Purchase[]; cents: number };

/** The purchases by month. The order of the purchases stays. */
export function byMonth(purchases: readonly Purchase[]): MonthGroup[] {
  const groups = new Map<number, Purchase[]>();
  for (const purchase of purchases) {
    const month = monthOf(purchase);
    groups.set(month, [...(groups.get(month) ?? []), purchase]);
  }
  return [...groups].map(([month, list]) => ({ month, purchases: list, cents: totalOf(list) }));
}

/** An article over all purchases of a period. */
export type Product = {
  key: string;
  name: string;
  category: Category;
  cents: number;
  /** The purchases with the article, in the order of the purchases. */
  bought: { purchase: Purchase; item: Item }[];
};

/** The same printed text is the same product. Without a printed text, the name counts. */
function productKey(item: Item): string {
  return `${item.category}:${(item.text === "" ? item.name : item.text).trim().toLowerCase()}`;
}

/** The products of the purchases, the largest amount first. The newest name counts. */
export function productsOf(purchases: readonly Purchase[]): Product[] {
  const products = new Map<string, Product>();
  for (const purchase of purchases) {
    for (const item of purchase.items) {
      const key = productKey(item);
      const product = products.get(key) ?? {
        key,
        name: item.name,
        category: item.category,
        cents: 0,
        bought: [],
      };
      product.cents += item.amountCents;
      product.bought.push({ purchase, item });
      products.set(key, product);
    }
  }
  return [...products.values()].toSorted((a, b) => b.cents - a.cents);
}

export type CategorySum = { category: Category; cents: number; products: Product[] };

/** The sums of the categories with a product, the largest first. */
export function categorySums(purchases: readonly Purchase[]): CategorySum[] {
  const products = productsOf(purchases);
  return CATEGORIES.map((category) => {
    const own = products.filter((product) => product.category === category);
    return { category, products: own, cents: own.reduce((sum, item) => sum + item.cents, 0) };
  })
    .filter((sum) => sum.products.length > 0)
    .toSorted((a, b) => b.cents - a.cents);
}

/** A saved purchase that is probably the same as `purchase`: store, day, amount and time fit. */
export function duplicateOf(
  data: PurchaseData,
  purchase: Pick<Purchase, "store" | "date" | "time" | "items">,
  ownId: string | null,
): Purchase | null {
  return (
    data.purchases.find(
      (other) =>
        other.id !== ownId &&
        other.date === purchase.date &&
        storeKey(other.store) === storeKey(purchase.store) &&
        amountOf(other) === amountOf(purchase) &&
        (other.time === null || purchase.time === null || other.time === purchase.time),
    ) ?? null
  );
}

/** Adds a purchase, or replaces the purchase with the same ID. */
export function savePurchase(data: PurchaseData, purchase: Purchase): PurchaseData {
  const exists = data.purchases.some((item) => item.id === purchase.id);
  return {
    ...data,
    purchases: exists
      ? data.purchases.map((item) => (item.id === purchase.id ? purchase : item))
      : [...data.purchases, purchase],
  };
}

export function removePurchase(data: PurchaseData, id: string): PurchaseData {
  return { ...data, purchases: data.purchases.filter((purchase) => purchase.id !== id) };
}

/** The names of the files of all other purchases. */
export function takenNames(data: PurchaseData, ownId: string): Set<string> {
  return new Set(
    data.purchases.flatMap((purchase) =>
      purchase.id !== ownId && purchase.file ? [purchase.file.name] : [],
    ),
  );
}

/** The number of items with a note: a doubt that the user did not answer yet. */
export function noteCount(purchase: Purchase): number {
  return purchase.items.filter((item) => item.note !== "").length;
}

/** Changes the item `itemId` of the purchase `purchaseId`. */
export function changeItem(
  data: PurchaseData,
  purchaseId: string,
  itemId: string,
  fields: Partial<Omit<Item, "id">>,
): PurchaseData {
  return {
    ...data,
    purchases: data.purchases.map((purchase) =>
      purchase.id === purchaseId
        ? {
            ...purchase,
            items: purchase.items.map((item) =>
              item.id === itemId ? { ...item, ...fields } : item,
            ),
          }
        : purchase,
    ),
  };
}

/** The names of the photos of the items of a purchase. */
export function photosOf(purchase: Pick<Purchase, "items">): string[] {
  return purchase.items.flatMap((item) => (item.photo === null ? [] : [item.photo]));
}

/** The photos of `old` that `saved` no longer has: the app removes their files. */
export function photosGone(old: Pick<Purchase, "items">, saved: Pick<Purchase, "items">): string[] {
  const kept = new Set(photosOf(saved));
  return photosOf(old).filter((name) => !kept.has(name));
}
