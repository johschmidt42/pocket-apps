// The places on the timeline: one unit of the axis is a month (view of a year) or a day (view of
// a month).

import { amountOf, monthOf, type Period } from "./purchases.ts";
import type { Purchase } from "./schema.ts";

/** The number of days of a month (1 to 12). */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** The number of units of the axis: 12 months, or the days of the month. */
export function unitsOf(period: Period): number {
  return period.month === null ? 12 : daysInMonth(period.year, period.month);
}

/** The part of the day from 0 to 1. Without a time, the middle of the day. */
function dayPart(time: string | null): number {
  if (time === null) return 0.5;
  return (Number(time.slice(0, 2)) + Number(time.slice(3, 5)) / 60) / 24;
}

/** The place of a purchase on the axis, in units from its left end. */
export function placeOf(purchase: Purchase, period: Period): number {
  const day = Number(purchase.date.slice(8, 10)) - 1 + dayPart(purchase.time);
  if (period.month !== null) return day;
  const month = monthOf(purchase);
  return month - 1 + day / daysInMonth(period.year, month);
}

/** Round steps for the top of the scale, in cents. */
const STEPS = [
  1000, 2000, 3000, 5000, 10_000, 15_000, 20_000, 30_000, 50_000, 100_000, 200_000, 500_000,
];

/** The top of the scale: the first round amount that is not smaller than the largest purchase. */
export function scaleTop(purchases: readonly Purchase[]): number {
  const largest = Math.max(0, ...purchases.map(amountOf));
  return STEPS.find((step) => step >= largest) ?? largest;
}
