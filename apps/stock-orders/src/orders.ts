// The orders of the data: filter, sums by security, and changes. Without browser code: `automation.ts`
// uses it in Node.js.

import { slugWords } from "@pocket-apps/core/receipt-file/names";
import type { Order, OrderData } from "./data-shape.ts";

/** What the main page shows. `null`: all. */
export type Period = {
  year: number | null;
  /** The key of a security, see `securityKey()`. */
  security: string | null;
};

export type Security = {
  key: string;
  name: string;
  isin: string;
  wkn: string;
  /** Its place in the data: the color of the security. It stays the same in each filter. */
  index: number;
};

type SecurityIds = Pick<Order, "isin" | "wkn" | "name">;

/** Two orders with the same key are for the same security. */
export function securityKey(order: SecurityIds): string {
  return order.isin || order.wkn || order.name.trim().toLowerCase();
}

/** All securities, in the order in which they came into the data. */
export function securitiesOf(data: OrderData): Security[] {
  return Array.from(groupBy(data.orders, securityKey), ([key, [first]], index) => ({
    key,
    name: first?.name ?? key,
    isin: first?.isin ?? "",
    wkn: first?.wkn ?? "",
    index,
  }));
}

export function yearOf(order: Pick<Order, "date">): number {
  return Number(order.date.slice(0, 4));
}

/** The years with orders, the newest first. */
export function yearsOf(data: OrderData): number[] {
  return [...new Set(data.orders.map(yearOf))].toSorted((a, b) => b - a);
}

/** The orders of a period, the newest first. */
export function ordersIn(data: OrderData, period: Period): Order[] {
  const moment = (order: Order) => `${order.date} ${order.time ?? ""}`;
  return data.orders
    .filter(
      (order) =>
        (period.year === null || yearOf(order) === period.year) &&
        (period.security === null || securityKey(order) === period.security),
    )
    .toSorted((a, b) => moment(b).localeCompare(moment(a)));
}

export type Sums = {
  buys: number;
  sells: number;
  boughtCents: number;
  soldCents: number;
  boughtShares: number;
  soldShares: number;
};

export function sumsOf(orders: readonly Order[]): Sums {
  const sums = {
    buys: 0,
    sells: 0,
    boughtCents: 0,
    soldCents: 0,
    boughtShares: 0,
    soldShares: 0,
  };
  for (const order of orders) {
    if (order.kind === "buy") {
      sums.buys += 1;
      sums.boughtCents += order.totalCents;
      sums.boughtShares += order.shares;
    } else {
      sums.sells += 1;
      sums.soldCents += order.totalCents;
      sums.soldShares += order.shares;
    }
  }
  return sums;
}

/** The sums of each security that has an order in `orders`. */
export function sumsBySecurity(
  securities: readonly Security[],
  orders: readonly Order[],
): { security: Security; sums: Sums }[] {
  return securities
    .map((security) => ({
      security,
      sums: sumsOf(orders.filter((order) => securityKey(order) === security.key)),
    }))
    .filter(({ sums }) => sums.buys + sums.sells > 0);
}

/** The items by their key, in the order of the list. */
export function groupBy<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
): Map<string, Item[]> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

/** The orders by month ("2025-01"), in the order of the list. */
export function byMonth(orders: readonly Order[]): { month: string; orders: Order[] }[] {
  const months = groupBy(orders, (order) => order.date.slice(0, 7));
  return Array.from(months, ([month, items]) => ({ month, orders: items }));
}

/**
 * Another order that is probably the same one. Two savings plans can buy the same on one day: then
 * the numbers of the orders are different.
 */
export function duplicateOf(
  data: OrderData,
  order: Omit<Order, "id" | "file">,
  id: string | null,
): Order | null {
  return (
    data.orders.find(
      (other) =>
        other.id !== id &&
        other.kind === order.kind &&
        isSameSecurity(other, order) &&
        other.date === order.date &&
        other.shares === order.shares &&
        other.totalCents === order.totalCents &&
        (other.orderNumber === "" ||
          order.orderNumber === "" ||
          other.orderNumber === order.orderNumber),
    ) ?? null
  );
}

/** True if both are the same security. One of them can miss a number that the other one has. */
export function isSameSecurity(a: SecurityIds, b: SecurityIds): boolean {
  if (a.isin !== "" && b.isin !== "") return a.isin === b.isin;
  if (a.wkn !== "" && b.wkn !== "") return a.wkn === b.wkn;
  return a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
}

/**
 * Changes the saved order with the same ID, or adds the order. All orders of its security get its
 * name, and the numbers that one of them has. Thus they stay one security.
 */
export function saveOrder(data: OrderData, order: Order): OrderData {
  const known = data.orders.some((item) => item.id === order.id);
  const orders = known
    ? data.orders.map((item) => (item.id === order.id ? order : item))
    : [...data.orders, order];
  const same = orders.filter((item) => isSameSecurity(item, order));
  const security = {
    name: order.name,
    isin: order.isin || (same.find(({ isin }) => isin !== "")?.isin ?? ""),
    wkn: order.wkn || (same.find(({ wkn }) => wkn !== "")?.wkn ?? ""),
  };
  return {
    ...data,
    orders: orders.map((item) => (same.includes(item) ? { ...item, ...security } : item)),
  };
}

export function removeOrder(data: OrderData, id: string): OrderData {
  return { ...data, orders: data.orders.filter((order) => order.id !== id) };
}

/** The names of the files of all orders except one. */
export function takenNames(data: OrderData, exceptId: string): Set<string> {
  return new Set(
    data.orders.flatMap((order) => (order.id !== exceptId && order.file ? [order.file.name] : [])),
  );
}

/** The name for the file, without its extension: "2025-01-20-kauf-a0rpwh". */
export function fileBaseName(
  order: Pick<Order, "date" | "kind" | "wkn" | "isin" | "name">,
): string {
  const security = order.wkn || order.isin || slugWords(order.name).slice(0, 4).join("-");
  const kind = order.kind === "buy" ? "kauf" : "verkauf";
  return [order.date, kind, ...slugWords(security)].join("-");
}
