import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema } from "./schema.ts";
import { testData, WORLD } from "./test-data.ts";

describe("schema", () => {
  it("is version 1 and starts without orders", () => {
    expect(currentVersion(schema)).toBe(1);
    expect(schema.validate.parse(schema.initial())).toEqual({ orders: [] });
  });

  it("takes valid orders, also without the numbers of the security", () => {
    expect(schema.validate.safeParse(testData()).success).toBe(true);
    const order = { ...WORLD, isin: "", wkn: "" };
    expect(schema.validate.safeParse({ orders: [order] }).success).toBe(true);
  });

  it.each([
    { shares: 0 },
    { isin: "IE00B4L5Y984" },
    { wkn: "A0" },
    { kind: "gift" },
    { name: " " },
  ])("refuses %o", (change) => {
    expect(schema.validate.safeParse({ orders: [{ ...WORLD, ...change }] }).success).toBe(false);
  });
});
