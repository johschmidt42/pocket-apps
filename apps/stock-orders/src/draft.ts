// The form of an order while the user types: the texts of the inputs. The sub-page keeps it in the
// browser history, so it stays over a reload.

import { centsToInput, parseEuro } from "@pocket-apps/core/euro";
import { parseNumber } from "@pocket-apps/core/numbers";
import { z } from "zod";
import { isSameSecurity, type Security } from "./orders.ts";
import { KINDS, type Kind, type Order } from "./schema.ts";
import { cleanId, isIsin, isWkn } from "./security-ids.ts";

export const draftSchema = z.object({
  kind: z.enum(KINDS),
  name: z.string(),
  isin: z.string(),
  wkn: z.string(),
  /** The day as an input of type "date" gives it: "2025-01-20", or "" when empty. */
  date: z.string(),
  /** The time as an input of type "time" gives it: "10:15", or "" when empty. */
  time: z.string(),
  shares: z.string(),
  price: z.string(),
  fees: z.string(),
  tax: z.string(),
  total: z.string(),
  savingsPlan: z.boolean(),
  broker: z.string(),
  venue: z.string(),
  orderNumber: z.string(),
  settlementDate: z.string(),
  /** The name of the picked file. The file itself is gone after a reload. */
  fileName: z.string().nullable(),
});

export type Draft = z.infer<typeof draftSchema>;

/** The fields with a text. */
export type TextField = Exclude<keyof Draft, "kind" | "savingsPlan" | "fileName">;

/** The id of the input of a field. */
export function fieldId(field: TextField): string {
  return `order-${field}`;
}

export function emptyDraft(today: string): Draft {
  return {
    kind: "buy",
    name: "",
    isin: "",
    wkn: "",
    date: today,
    time: "",
    shares: "",
    price: "",
    fees: "",
    tax: "",
    total: "",
    savingsPlan: false,
    broker: "",
    venue: "",
    orderNumber: "",
    settlementDate: "",
    fileName: null,
  };
}

/** A number for its input: 2.4691 → "2,4691". */
export function numberToInput(value: number): string {
  // Not String(): it gives "1e-7" for a very small number.
  return value.toLocaleString("de-DE", { useGrouping: false, maximumFractionDigits: 8 });
}

/** Fees and taxes of 0 leave their input empty. */
export function optionalCents(cents: number): string {
  return cents === 0 ? "" : centsToInput(cents);
}

export function draftOfOrder(order: Order): Draft {
  return {
    kind: order.kind,
    name: order.name,
    isin: order.isin,
    wkn: order.wkn,
    date: order.date,
    time: order.time ?? "",
    shares: numberToInput(order.shares),
    price: numberToInput(order.price),
    fees: optionalCents(order.feesCents),
    tax: optionalCents(order.taxCents),
    total: centsToInput(order.totalCents),
    savingsPlan: order.savingsPlan,
    broker: order.broker,
    venue: order.venue,
    orderNumber: order.orderNumber,
    settlementDate: order.settlementDate ?? "",
    fileName: order.file?.originalName ?? null,
  };
}

/** The form with a security that the data knows: each order of it gets the same name. */
export function withSecurity(draft: Draft, security: Security): Draft {
  return { ...draft, name: security.name, isin: security.isin, wkn: security.wkn };
}

/** The security of the form if the data knows it, or `null`. */
export function knownSecurity(draft: Draft, securities: readonly Security[]): Security | null {
  const ids = { isin: cleanId(draft.isin), wkn: cleanId(draft.wkn), name: draft.name };
  return securities.find((security) => isSameSecurity(security, ids)) ?? null;
}

function centsOrZero(text: string): number | null {
  return text.trim() === "" ? 0 : parseEuro(text);
}

/** The amount in cents that follows from shares, price, fees and taxes. */
function expectedCents(kind: Kind, value: number, fees: number, tax: number): number {
  const costs = fees + tax;
  return Math.round(value * 100) + (kind === "buy" ? costs : -costs);
}

export type SumState =
  /** A number is missing or wrong. */
  | { kind: "open" }
  /** The amount is empty, or it does not fit. `expected` is in cents. */
  | { kind: "missing" | "different"; expected: number }
  | { kind: "fits" };

/**
 * Compares the amount with shares × price and the costs. The bank rounds the shares and the price
 * before it prints them, so a small difference is normal.
 */
export function sumState(draft: Draft): SumState {
  const shares = parseNumber(draft.shares);
  const price = parseNumber(draft.price);
  const fees = centsOrZero(draft.fees);
  const tax = centsOrZero(draft.tax);
  if (shares === null || price === null || fees === null || tax === null) return { kind: "open" };
  const expected = expectedCents(draft.kind, shares * price, fees, tax);
  if (expected <= 0) return { kind: "open" };
  if (draft.total.trim() === "") return { kind: "missing", expected };
  const total = parseEuro(draft.total);
  if (total === null) return { kind: "open" };
  const tolerance = 1 + price * 0.05 + shares * 0.5;
  return Math.abs(total - expected) <= tolerance
    ? { kind: "fits" }
    : { kind: "different", expected };
}

type Problem = { kind: "error"; message: string; field: TextField };

export type DraftCheck = { kind: "ok"; fields: Omit<Order, "id" | "file"> } | Problem;

const ISO_DAY = z.iso.date();

function problem(message: string, field: TextField): Problem {
  return { kind: "error", message, field };
}

/** Checks the form. Gives the fields of the order, or the first problem as a German sentence. */
export function checkDraft(draft: Draft): DraftCheck {
  const isin = cleanId(draft.isin);
  const wkn = cleanId(draft.wkn);
  if (draft.name.trim() === "") return problem("Gib den Namen des Wertpapiers ein.", "name");
  if (isin !== "" && !isIsin(isin)) {
    return problem("Die ISIN stimmt nicht. Vergleiche sie mit der Abrechnung.", "isin");
  }
  if (wkn !== "" && !isWkn(wkn)) return problem("Eine WKN hat 6 Buchstaben oder Ziffern.", "wkn");
  if (!ISO_DAY.safeParse(draft.date).success) return problem("Gib den Tag der Order ein.", "date");
  const shares = parseNumber(draft.shares);
  if (shares === null || shares <= 0) return problem("Gib die Zahl der Anteile ein.", "shares");
  const price = parseNumber(draft.price);
  if (price === null || price <= 0) return problem("Gib den Kurs ein.", "price");
  const feesCents = centsOrZero(draft.fees);
  if (feesCents === null || feesCents < 0) return problem("Die Gebühren sind kein Betrag.", "fees");
  const taxCents = centsOrZero(draft.tax);
  if (taxCents === null) return problem("Die Steuern sind kein Betrag.", "tax");
  const totalCents = parseEuro(draft.total);
  if (totalCents === null || totalCents < 0) return problem("Gib den Betrag ein.", "total");
  return {
    kind: "ok",
    fields: {
      kind: draft.kind,
      name: draft.name.trim(),
      isin,
      wkn,
      date: draft.date,
      time: draft.time === "" ? null : draft.time,
      shares,
      price,
      feesCents,
      taxCents,
      totalCents,
      savingsPlan: draft.savingsPlan,
      broker: draft.broker.trim(),
      venue: draft.venue.trim(),
      orderNumber: draft.orderNumber.trim(),
      settlementDate: draft.settlementDate === "" ? null : draft.settlementDate,
    },
  };
}
