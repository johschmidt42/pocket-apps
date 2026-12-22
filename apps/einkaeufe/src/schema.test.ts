import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema } from "./schema.ts";
import { EDEKA, testData } from "./test-data.ts";

describe("schema", () => {
  it("is version 1 and starts without purchases", () => {
    expect(currentVersion(schema)).toBe(1);
    expect(schema.validate.parse(schema.initial())).toEqual({ purchases: [] });
  });

  it("takes valid purchases", () => {
    expect(schema.validate.safeParse(testData()).success).toBe(true);
  });

  it("refuses a purchase without items, a wrong time and an unknown category", () => {
    const parse = (change: object) =>
      schema.validate.safeParse({ purchases: [{ ...EDEKA, ...change }] }).success;
    expect(parse({ items: [] })).toBe(false);
    expect(parse({ time: "19:26:11" })).toBe(false);
    expect(parse({ items: [{ ...EDEKA.items[0], category: "Obst" }] })).toBe(false);
  });
});
