import { describe, expect, it } from "vitest";
import { toV2 } from "./to-v2.ts";

/** A data file of schema version 1 (app version 1.0). Never change this example. */
const V1_DATA = {
  groups: [
    {
      id: "g1",
      name: "Werbungskosten",
      categories: [{ id: "c1", name: "Fachliteratur" }],
      allowances: [{ year: 2023, amountCents: 123_000 }],
    },
    { id: "g2", name: "Auto", categories: [{ id: "a1", name: "Tanken" }], allowances: [] },
  ],
  receipts: [
    {
      id: "r1",
      groupId: "g1",
      date: "2026-03-15",
      vendor: "Thalia",
      title: "Fachbuch",
      invoiceTotalCents: null,
      items: [{ id: "i1", text: "Fachbuch", amountCents: 4999, categoryId: "c1" }],
      file: null,
      note: "",
    },
  ],
};

describe("toV2", () => {
  it("removes the lump sums of the groups and keeps the rest", () => {
    expect(toV2(V1_DATA)).toEqual({
      groups: [
        { id: "g1", name: "Werbungskosten", categories: [{ id: "c1", name: "Fachliteratur" }] },
        { id: "g2", name: "Auto", categories: [{ id: "a1", name: "Tanken" }] },
      ],
      receipts: V1_DATA.receipts,
    });
  });

  it("refuses data without groups", () => {
    expect(() => toV2({ receipts: [] })).toThrow();
  });
});
