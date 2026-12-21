import { describe, expect, it } from "vitest";
import { toV3 } from "./to-v3.ts";

/** A data file of schema version 2 (app version 4.4). Never change this example. */
const V2_DATA = {
  groups: [{ id: "g1", name: "Werbungskosten", categories: [{ id: "c1", name: "Fachliteratur" }] }],
  receipts: [
    {
      id: "r1",
      groupId: "g1",
      date: "2026-03-15",
      vendor: "Thalia",
      title: "Fachbuch",
      invoiceTotalCents: 5298,
      items: [{ id: "i1", text: "Fachbuch", amountCents: 4999, categoryId: "c1" }],
      file: { name: "2026-03-15-thalia-fachbuch.pdf", originalName: "a.pdf", type: "" },
      note: "",
    },
  ],
};

describe("toV3", () => {
  it("gives each receipt an empty list of skipped lines and keeps the rest", () => {
    expect(toV3(V2_DATA)).toEqual({
      groups: V2_DATA.groups,
      receipts: [{ ...V2_DATA.receipts[0], skipped: [] }],
    });
  });

  it("refuses data without receipts", () => {
    expect(() => toV3({ groups: [] })).toThrow();
  });
});
