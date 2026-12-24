// Does the amount of an order fit its shares, its price and its costs? Without browser code:
// `automation.ts` uses it in Node.js.

import type { Order } from "./data-shape.ts";

/** The amount in cents that follows from shares, price, fees and taxes. */
export function expectedCents(
  order: Pick<Order, "kind" | "shares" | "price" | "feesCents" | "taxCents">,
): number {
  const costs = order.feesCents + order.taxCents;
  return Math.round(order.shares * order.price * 100) + (order.kind === "buy" ? costs : -costs);
}

/**
 * True if the amount is the expected one. The bank rounds the shares and the price before it prints
 * them, so a difference of some cents is normal.
 */
export function fits(
  order: Pick<Order, "shares" | "price" | "totalCents">,
  expected: number,
): boolean {
  const tolerance = 1 + order.price * 0.05 + order.shares * 0.5;
  return Math.abs(order.totalCents - expected) <= tolerance;
}
