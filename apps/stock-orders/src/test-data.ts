// Data for the unit tests: two securities, three purchases and one sale. All values are made up.

import type { Order, OrderData } from "./schema.ts";

export const WORLD: Order = {
  id: "o1",
  kind: "buy",
  name: "iShares Core MSCI World UCITS ETF (Acc)",
  isin: "IE00B4L5Y983",
  wkn: "A0RPWH",
  date: "2025-01-20",
  time: "10:15",
  shares: 4.9975,
  price: 100.05,
  feesCents: 0,
  taxCents: 0,
  totalCents: 50_000,
  savingsPlan: true,
  broker: "DKB",
  venue: "Außerbörslich (Tradegate)",
  orderNumber: "111111/11.00",
  settlementDate: "2025-01-22",
  file: {
    name: "2025-01-20-kauf-a0rpwh.pdf",
    originalName: "Kauf.pdf",
    type: "application/pdf",
  },
};

export const WORLD_2024: Order = {
  ...WORLD,
  id: "o2",
  date: "2024-03-05",
  shares: 10,
  price: 90,
  totalCents: 90_000,
  orderNumber: "222222/22.00",
  file: null,
};

export const APPLE: Order = {
  ...WORLD,
  id: "o3",
  name: "Apple",
  isin: "US0378331005",
  wkn: "865985",
  date: "2025-01-21",
  time: null,
  shares: 2,
  price: 200,
  feesCents: 1000,
  totalCents: 41_000,
  savingsPlan: false,
  broker: "",
  venue: "",
  orderNumber: "",
  settlementDate: null,
  file: null,
};

export const APPLE_SALE: Order = {
  ...APPLE,
  id: "o4",
  kind: "sell",
  date: "2025-06-02",
  shares: 1,
  price: 250,
  taxCents: 1500,
  totalCents: 22_500,
};

export function testData(): OrderData {
  return { orders: [WORLD, WORLD_2024, APPLE, APPLE_SALE] };
}

/** The data file of the app as text, with `data`. */
export function fileText(data: OrderData): string {
  return JSON.stringify({
    app: "stock-orders",
    schemaVersion: 1,
    savedWith: "1.0",
    savedAt: "2026-12-24T12:00:00.000Z",
    data,
  });
}
