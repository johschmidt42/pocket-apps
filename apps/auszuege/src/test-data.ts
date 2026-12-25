// Data for the unit tests: an account, a card and a depot. All values are made up. The IBANs are
// public examples.

import type { Account, Booking, Holding, Statement, StatementData } from "./schema.ts";

export const SAVINGS: Account = {
  id: "a1",
  bank: "DKB",
  kind: "savings",
  name: "Tagesgeld",
  number: "DE02120300000000202051",
};

export const DEPOT: Account = {
  id: "a2",
  bank: "ING",
  kind: "depot",
  name: "Depot",
  number: "7001234567",
};

export const RENT: Booking = {
  id: "b1",
  date: "2024-01-15",
  amountCents: -80_000,
  party: "Hausverwaltung Muster",
  purpose: "Miete Januar",
  type: "Dauerauftrag",
  note: "",
  page: 1,
};

export const SALARY: Booking = {
  id: "b2",
  date: "2024-01-30",
  amountCents: 250_000,
  party: "Beispiel GmbH",
  purpose: "Gehalt 01/2024",
  type: "",
  note: "",
  page: null,
};

export const JANUARY: Statement = {
  id: "s1",
  accountId: "a1",
  label: "1/2024",
  from: "2024-01-01",
  to: "2024-01-31",
  openingCents: 100_000,
  closingCents: 270_000,
  bookings: [RENT, SALARY],
  holdings: [],
  note: "",
  file: {
    name: "2024-01-31-dkb-tagesgeld-2051.pdf",
    originalName: "2024-01-31-dkb-tagesgeld-2051.pdf",
    type: "application/pdf",
  },
};

/** March: February is missing. The bookings do not give the closing balance. */
export const MARCH: Statement = {
  ...JANUARY,
  id: "s2",
  label: "",
  from: "2024-03-01",
  to: "2024-03-31",
  openingCents: 300_000,
  closingCents: 300_500,
  bookings: [
    {
      ...SALARY,
      id: "b3",
      date: "2024-03-28",
      amountCents: 400,
      party: "",
      purpose: "",
      type: "Zinsen",
    },
  ],
  file: null,
};

export const WORLD: Holding = {
  id: "h1",
  name: "MSCI World ETF",
  isin: "IE00B4L5Y983",
  wkn: "A0RPWH",
  shares: 10,
  price: 100.5,
  valueCents: 100_500,
  page: 2,
};

export const DEPOT_2023: Statement = {
  id: "s3",
  accountId: "a2",
  label: "",
  from: null,
  to: "2023-12-31",
  openingCents: null,
  closingCents: 120_500,
  bookings: [],
  holdings: [
    WORLD,
    {
      id: "h2",
      page: null,
      name: "Beispiel AG",
      isin: "",
      wkn: "",
      shares: 1,
      price: null,
      valueCents: 20_000,
    },
  ],
  note: "",
  file: JANUARY.file,
};

export function testData(): StatementData {
  return { accounts: [SAVINGS, DEPOT], statements: [JANUARY, MARCH, DEPOT_2023] };
}

/** The data file of the app as text, with `data`. */
export function fileText(data: StatementData): string {
  return JSON.stringify({
    app: "auszuege",
    schemaVersion: 2,
    savedWith: "1.0",
    savedAt: "2026-12-24T12:00:00.000Z",
    data,
  });
}
