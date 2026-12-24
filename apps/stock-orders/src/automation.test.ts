import { describe, expect, it } from "vitest";
import { addEntry, answerSchema, emptyFile, isKnown, type Source } from "./automation.ts";
import { schema, type Order } from "./data-shape.ts";
import { APPLE, fileText, testData, WORLD } from "./test-data.ts";

const NOW = new Date("2026-12-24T12:00:00.000Z");

const SOURCE: Source = {
  id: "abc123",
  originalName: "Kauf_zu_Depot_123.pdf",
  extension: ".pdf",
  type: "application/pdf",
};

/** An entry as the AI writes it: without the ID and the file. */
function entryOf(order: Order, change: Partial<Order> = {}) {
  const { id, file, ...entry } = { ...order, ...change };
  expect([id, file]).toHaveLength(2);
  return entry;
}

const NEW = entryOf(WORLD, {
  name: "ISHSIII-CORE MSCI WLD",
  date: "2025-02-20",
  settlementDate: "2025-02-24",
  orderNumber: "555555/55.00",
});

const ordersIn = (text: string) =>
  schema.validate.parse((JSON.parse(text) as { data: unknown }).data).orders;

describe("the automation", () => {
  it("adds an order with the known name and without the name of the source file", () => {
    const text = fileText(testData());
    const result = addEntry(text, NEW, SOURCE, NOW);
    expect(result).toMatchObject({
      status: "added",
      fileName: "2025-02-20-kauf-a0rpwh.pdf",
      title: `Kauf, ${WORLD.name}, 2025-02-20, 4,9975 Anteile, 500,00 €`,
    });
    if (result.status !== "added") return;
    expect(ordersIn(result.text)).toHaveLength(5);
    expect(ordersIn(result.text)[4]).toMatchObject({ id: "abc123", name: WORLD.name });
    expect(result.text).not.toContain("Depot_123");
    expect(isKnown(result.text, "abc123")).toBe(true);
    expect(addEntry(result.text, NEW, SOURCE, NOW)).toEqual({ status: "known" });
  });

  it("starts with an empty file, takes a sale, and takes the next free file name", () => {
    const sale = entryOf(APPLE, { kind: "sell", feesCents: 0, totalCents: 40_000 });
    const source = { ...SOURCE, takenNames: ["2025-01-21-verkauf-865985.pdf"] };
    expect(isKnown(emptyFile(), SOURCE.id)).toBe(false);
    expect(addEntry(emptyFile(), sale, source)).toMatchObject({
      status: "added",
      fileName: "2025-01-21-verkauf-865985-2.pdf",
      title: "Verkauf, Apple, 2025-01-21, 2 Anteile, 400,00 €",
    });
  });

  it("takes the WKN of the known security if the statement has none", () => {
    const result = addEntry(fileText(testData()), { ...NEW, wkn: "" }, SOURCE, NOW);
    expect(result).toMatchObject({ fileName: "2025-02-20-kauf-a0rpwh.pdf" });
  });

  it("knows an order that the user entered in the app", () => {
    const text = fileText(testData());
    expect(addEntry(text, entryOf(WORLD), SOURCE, NOW)).toEqual({ status: "known" });
    // The same numbers, but another order or another security.
    for (const change of [{ orderNumber: "9" }, { isin: APPLE.isin, wkn: APPLE.wkn }]) {
      expect(addEntry(text, entryOf(WORLD, change), SOURCE, NOW).status).toBe("added");
    }
  });

  it.each<[Partial<Order>, string]>([
    [{ isin: "" }, "ISIN is missing"],
    [{ isin: "IE00B4L5Y984" }, "check digit is wrong"],
    [{ wkn: "A0" }, "6 characters"],
    [{ totalCents: 5_000 }, "give 50000 cents, but totalCents is 5000"],
    [{ totalCents: 0 }, "totalCents is 0"],
    [{ date: "2027-01-10", settlementDate: null }, "in the future"],
    [{ settlementDate: "2025-02-01" }, "before the date"],
    [{ shares: 0 }, "shares"],
  ])("tells the AI what is wrong with %o", (change, text) => {
    const result = addEntry(emptyFile(), { ...NEW, ...change }, SOURCE, NOW);
    expect(result.status).toBe("wrong");
    expect(result.status === "wrong" && result.problems.join(" ")).toContain(text);
  });

  it("asks the AI for each field except the ID and the file", () => {
    expect(answerSchema).toMatchObject({ required: Object.keys(NEW), additionalProperties: false });
  });
});
