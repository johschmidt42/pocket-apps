import { currentVersion } from "@pocket-apps/core/data-file";
import { describe, expect, it } from "vitest";
import { schema, WORK_CATEGORIES } from "./schema.ts";
import { BOOK, testData } from "./test-data.ts";

describe("belege schema", () => {
  it("has the app ID of the data file", () => {
    expect(schema.app).toBe("belege");
  });

  it("is at version 1", () => {
    // When you add a migration, update this test and add a test for the migration.
    expect(currentVersion(schema)).toBe(1);
  });

  it("starts with the group Werbungskosten and its lump sum", () => {
    const data = schema.validate.parse(schema.initial());
    expect(data.receipts).toEqual([]);
    expect(data.groups.map((group) => group.name)).toEqual(["Werbungskosten"]);
    expect(data.groups[0]?.categories.map((category) => category.name)).toEqual([
      ...WORK_CATEGORIES,
    ]);
    expect(data.groups[0]?.allowances).toEqual([{ year: 2023, amountCents: 123_000 }]);
  });

  it("accepts the test data", () => {
    expect(schema.validate.safeParse(testData()).success).toBe(true);
  });

  it("rejects a receipt without its group, or a line with a category of another group", () => {
    const data = testData();
    expect(
      schema.validate.safeParse({ ...data, receipts: [{ ...BOOK, groupId: "nope" }] }).success,
    ).toBe(false);
    const foreign = { ...BOOK, items: [{ ...BOOK.items[0], categoryId: "a1" }] };
    expect(schema.validate.safeParse({ ...data, receipts: [foreign] }).success).toBe(false);
  });

  it("rejects a receipt without lines and a file without groups", () => {
    const data = testData();
    expect(schema.validate.safeParse({ ...data, receipts: [{ ...BOOK, items: [] }] }).success).toBe(
      false,
    );
    expect(schema.validate.safeParse({ groups: [], receipts: [] }).success).toBe(false);
  });
});
