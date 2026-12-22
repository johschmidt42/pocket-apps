// Data for the unit tests: two purchases at Edeka and one at Lidl.

import type { Item, Purchase, PurchaseData } from "./schema.ts";

function item(id: string, name: string, amountCents: number, more: Partial<Item> = {}): Item {
  return {
    id,
    text: name.toUpperCase(),
    name,
    quantity: 1,
    unit: "piece",
    amountCents,
    category: "produce",
    note: "",
    photo: null,
    ...more,
  };
}

export const EDEKA: Purchase = {
  id: "p1",
  store: "Edeka",
  branch: "Musterstr. 3, Würzburg",
  date: "2022-12-09",
  time: "19:26",
  totalCents: 567,
  items: [
    item("i1", "Thunfisch", 298, { quantity: 2, category: "meat" }),
    item("i2", "Kohlrabi", 99),
    item("i3", "Bananen", 180, { quantity: 1.2, unit: "kg", note: "Bio oder nicht?" }),
    item("i4", "Rabatt auf Kohlrabi", -10, { text: "" }),
  ],
  file: { name: "2022-12-09-edeka.pdf", originalName: "Kassenbon.pdf", type: "application/pdf" },
};

export const EDEKA_OCTOBER: Purchase = {
  id: "p2",
  store: "EDEKA ",
  branch: "",
  date: "2022-10-21",
  time: null,
  totalCents: null,
  items: [item("i5", "Kohlrabi frisch", 89, { text: "Kohlrabi" })],
  file: null,
};

export const LIDL: Purchase = {
  id: "p3",
  store: "Lidl",
  branch: "",
  date: "2021-05-04",
  time: "10:00",
  totalCents: 500,
  items: [item("i6", "Kaffee", 499, { category: "drinks" })],
  file: null,
};

export function testData(): PurchaseData {
  return { purchases: [EDEKA_OCTOBER, EDEKA, LIDL] };
}

/** The data file of the app as text, with `data`. */
export function fileText(data: PurchaseData): string {
  return JSON.stringify({
    app: "einkaeufe",
    schemaVersion: 1,
    savedWith: "1.0",
    savedAt: "2026-12-22T12:00:00.000Z",
    data,
  });
}
