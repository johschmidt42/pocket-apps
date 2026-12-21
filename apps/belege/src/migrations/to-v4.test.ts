import { describe, expect, it } from "vitest";
import { toV4 } from "./to-v4.ts";

/** A data file of schema version 3 (app version 5.0). Never change this example. */
const V3_DATA = {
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
      skipped: [{ id: "s1", text: "Zahnbürste", amountCents: 299, categoryId: "c1" }],
      file: null,
      note: "",
    },
  ],
};

describe("toV4", () => {
  it("gives each line no photo and keeps the rest", () => {
    expect(toV4(V3_DATA)).toEqual({
      groups: V3_DATA.groups,
      receipts: [
        {
          ...V3_DATA.receipts[0],
          items: [{ id: "i1", text: "Fachbuch", amountCents: 4999, categoryId: "c1", photo: null }],
          skipped: [
            { id: "s1", text: "Zahnbürste", amountCents: 299, categoryId: "c1", photo: null },
          ],
        },
      ],
    });
  });

  it("refuses receipts without their lists of lines", () => {
    expect(() => toV4({ receipts: [{ items: [] }] })).toThrow();
  });
});
