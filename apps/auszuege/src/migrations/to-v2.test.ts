import { describe, expect, it } from "vitest";
import { toV2 } from "./to-v2.ts";

/** Data of schema version 1. */
const OLD = {
  accounts: [
    { id: "a1", bank: "DKB", kind: "savings", name: "Tagesgeld", number: "DE02120300000000202051" },
  ],
  statements: [
    {
      id: "s1",
      accountId: "a1",
      label: "1/2024",
      from: "2024-01-01",
      to: "2024-01-31",
      openingCents: 100_000,
      closingCents: 20_000,
      bookings: [
        {
          id: "b1",
          date: "2024-01-15",
          amountCents: -80_000,
          party: "Hausverwaltung Muster",
          purpose: "Miete Januar",
          type: "Dauerauftrag",
          page: 1,
        },
      ],
      holdings: [],
      file: null,
    },
  ],
};

describe("toV2", () => {
  it("gives each statement and each booking an empty note", () => {
    const [statement] = OLD.statements;
    expect(toV2(OLD)).toEqual({
      ...OLD,
      statements: [{ ...statement, note: "", bookings: [{ ...statement?.bookings[0], note: "" }] }],
    });
  });
});
