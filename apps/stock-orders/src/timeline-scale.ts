// The places and the heights of the bars on the timeline. The unit of the axis is a month.

import { groupBy, securityKey, yearOf, type Security } from "./orders.ts";
import type { Kind, Order } from "./schema.ts";

/** One bar: the amount of one security on one day, or in one month. */
export type Bar = {
  key: string;
  kind: Kind;
  /** The middle of the bar, in months from the left end of the axis. */
  at: number;
  /** The amount below this bar in its column, and the amount of the bar, in cents. */
  from: number;
  cents: number;
  /** The place of the security, for its color. */
  color: number;
};

export type Timeline = {
  /** The years on the axis. With one year, the axis shows its months, and each day has its column. */
  years: number[];
  bars: Bar[];
  /** The highest column of purchases and of sales, in cents. */
  up: number;
  down: number;
};

/** The number of days of a month (1 to 12). */
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** All years from the first to the last order. */
function yearRange(orders: readonly Order[]): number[] {
  const years = orders.map(yearOf);
  const first = Math.min(...years);
  return Array.from({ length: Math.max(...years) - first + 1 }, (_, index) => first + index);
}

/** The bars of `orders`: purchases go up, sales go down. `orders` has at least one order. */
export function timelineOf(orders: readonly Order[], securities: readonly Security[]): Timeline {
  const years = yearRange(orders);
  const [firstYear = 0] = years;
  const byDay = years.length === 1;
  const columns = groupBy(
    orders,
    (order) => `${order.kind} ${order.date.slice(0, byDay ? 10 : 7)}`,
  );
  const bars: Bar[] = [];
  const top: Record<Kind, number> = { buy: 0, sell: 0 };
  for (const [column, items] of columns) {
    const [first] = items;
    if (!first) continue;
    const year = yearOf(first);
    const month = Number(first.date.slice(5, 7));
    const part = byDay ? (Number(first.date.slice(8, 10)) - 0.5) / daysInMonth(year, month) : 0.5;
    let from = 0;
    for (const { key, index } of securities) {
      const cents = items
        .filter((order) => securityKey(order) === key)
        .reduce((sum, order) => sum + order.totalCents, 0);
      if (cents === 0) continue;
      bars.push({
        key: `${column} ${key}`,
        kind: first.kind,
        at: (year - firstYear) * 12 + month - 1 + part,
        from,
        cents,
        color: index,
      });
      from += cents;
    }
    top[first.kind] = Math.max(top[first.kind], from);
  }
  return { years, bars, up: top.buy, down: top.sell };
}
