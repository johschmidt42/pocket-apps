// Data for the unit tests: two groups and three receipts.

import type { Group, Receipt, ReceiptData } from "./schema.ts";

export const WORK: Group = {
  id: "g1",
  name: "Werbungskosten",
  categories: [
    { id: "c1", name: "Arbeitsmittel" },
    { id: "c2", name: "Fachliteratur" },
    { id: "c3", name: "Sonstiges" },
  ],
  allowances: [{ year: 2023, amountCents: 123_000 }],
};

export const CAR: Group = {
  id: "g2",
  name: "Auto",
  categories: [{ id: "a1", name: "Tanken" }],
  allowances: [],
};

export const BOOK: Receipt = {
  id: "r1",
  groupId: "g1",
  date: "2026-03-15",
  vendor: "Thalia",
  title: "Fachbuch TypeScript",
  invoiceTotalCents: 5298,
  items: [{ id: "i1", text: "Fachbuch TypeScript", amountCents: 4999, categoryId: "c2" }],
  file: { name: "beleg-r1.pdf", originalName: "Rechnung.pdf", type: "application/pdf" },
  note: "",
};

export const MONITOR: Receipt = {
  id: "r2",
  groupId: "g1",
  date: "2026-05-02",
  vendor: "Amazon",
  title: "Monitor und Tastatur",
  invoiceTotalCents: null,
  items: [
    { id: "i2", text: "Monitor", amountCents: 32_990, categoryId: "c1" },
    { id: "i3", text: "Tastatur", amountCents: 8990, categoryId: "c1" },
  ],
  file: null,
  note: "Fürs Homeoffice",
};

export const OLD_BOOK: Receipt = {
  ...BOOK,
  id: "r3",
  date: "2025-11-20",
  title: "Fachbuch React",
  items: [{ id: "i4", text: "Fachbuch React", amountCents: 3990, categoryId: "c2" }],
  file: { name: "beleg-r3.jpg", originalName: "foto.jpg", type: "image/jpeg" },
};

export function testData(): ReceiptData {
  return { groups: [WORK, CAR], receipts: [BOOK, MONITOR, OLD_BOOK] };
}

/** The data file of the app as text, with `data`. */
export function fileText(data: ReceiptData): string {
  return JSON.stringify({
    app: "belege",
    schemaVersion: 1,
    savedWith: "1.0",
    savedAt: "2026-12-10T12:00:00.000Z",
    data,
  });
}
