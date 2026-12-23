import { describe, expect, it } from "vitest";
import {
  addEntry,
  answerSchema,
  emptyFile,
  instructions,
  isKnown,
  type Source,
} from "./automation.ts";
import { schema } from "./data-shape.ts";
import { EDEKA, testData } from "./test-data.ts";

const NOW = new Date("2026-12-22T10:00:00.000Z");
const FILE = JSON.stringify({
  app: "einkaeufe",
  schemaVersion: 1,
  savedWith: "1.0",
  savedAt: "2026-12-01T10:00:00.000Z",
  data: testData(),
});
const SOURCE: Source = {
  id: "00000000000000a1",
  originalName: "Kassenbon.pdf",
  extension: ".pdf",
  type: "application/pdf",
};
const line = { quantity: 1, unit: "piece", category: "dairy", note: "" };
const ENTRY = {
  store: "Edeka",
  branch: "",
  date: "2026-12-19",
  time: "15:35",
  totalCents: 225,
  items: [
    { ...line, text: "MILCH", name: "Milch", amountCents: 129, note: "Frisch oder haltbar?" },
    { ...line, text: "BANANEN", name: "Bananen", amountCents: 106, quantity: 0.532, unit: "kg" },
    { ...line, text: "Rabatt", name: "Rabatt auf Bananen", amountCents: -10 },
  ],
};
/** The lines of a purchase in the data, as the AI writes them. */
const EDEKA_ITEMS = EDEKA.items.map((item) => ({
  text: item.text,
  name: item.name,
  quantity: item.quantity,
  unit: item.unit,
  amountCents: item.amountCents,
  category: item.category,
  note: item.note,
}));
const add = (change: object = {}) => addEntry(FILE, { ...ENTRY, ...change }, SOURCE, NOW);
const problems = (...input: Parameters<typeof add>) => {
  const result = add(...input);
  return result.status === "wrong" ? result.problems.join("\n") : result.status;
};

describe("addEntry", () => {
  it("adds the purchase and keeps the others", () => {
    const result = add();
    if (result.status !== "added") throw new Error(result.status);
    expect(result.fileName).toBe("2026-12-19-edeka.pdf");
    expect(result.title).toBe("Edeka, 2026-12-19, 2,25 €, 3 lines, 2 doubts");
    expect(result.notes).toEqual(["Milch: Frisch oder haltbar?", "Bananen: Bio oder nicht?"]);
    const saved = JSON.parse(result.text) as { savedAt: string; data: unknown };
    expect(saved.savedAt).toBe(NOW.toISOString());
    const { purchases } = schema.validate.parse(saved.data);
    expect(purchases.slice(0, -1)).toEqual(schema.validate.parse(testData()).purchases);
    expect(purchases.at(-1)).toMatchObject({ id: SOURCE.id, totalCents: 225, date: "2026-12-19" });
    expect(isKnown(result.text, SOURCE.id)).toBe(true);
    expect(addEntry(result.text, ENTRY, SOURCE).status).toBe("known");
  });

  it("knows a purchase that the user added with another ID", () => {
    const { store, branch, date, time, totalCents } = EDEKA;

    const entry = { store, branch, date, time, totalCents, items: EDEKA_ITEMS };
    expect(isKnown(FILE, SOURCE.id)).toBe(false);
    expect(addEntry(FILE, entry, SOURCE, NOW).status).toBe("known");
  });

  it("adds a purchase if it is not sure that it is the same", () => {
    const { store, branch, date, totalCents } = EDEKA;
    const entry = { store, branch, date, time: null, totalCents, items: EDEKA_ITEMS };
    expect(addEntry(FILE, entry, SOURCE, NOW).status).toBe("added");
  });

  it("adds two purchases of the same shop, day and amount if both have no time", () => {
    const entry = { ...ENTRY, time: null };
    const first = addEntry(FILE, entry, SOURCE, NOW);
    if (first.status !== "added") throw new Error(first.status);
    const second = { ...SOURCE, id: "00000000000000b2" };
    expect(addEntry(first.text, entry, second, NOW).status).toBe("added");
    expect(addEntry(first.text, entry, SOURCE, NOW).status).toBe("known");
  });

  it("counts up if the data or the folder has a file with this name", () => {
    const first = add();
    if (first.status !== "added") throw new Error(first.status);
    const other = { ...ENTRY, time: "18:00" };
    const second = { ...SOURCE, id: "00000000000000b2", extension: ".JPEG", type: "image/jpeg" };
    expect(addEntry(first.text, other, second, NOW)).toMatchObject({
      fileName: "2026-12-19-edeka.jpg",
    });
    const third = { ...SOURCE, id: second.id };
    expect(addEntry(first.text, other, third, NOW)).toMatchObject({
      fileName: "2026-12-19-edeka-2.pdf",
    });
    const takenNames = ["2026-12-19-edeka-2.pdf"];
    expect(addEntry(first.text, other, { ...third, takenNames }, NOW)).toMatchObject({
      fileName: "2026-12-19-edeka-3.pdf",
    });
  });

  it("starts with an empty file, and writes umlauts in the file name as letters", () => {
    const result = addEntry(emptyFile(), { ...ENTRY, store: "Müller" }, SOURCE, NOW);
    expect(result).toMatchObject({ fileName: "2026-12-19-mueller.pdf" });
  });

  it("keeps the name of a discount that repeats the text of an article", () => {
    const items = [
      { ...line, text: "KAFFEE", name: "Kaffee", amountCents: 235 },
      { ...line, text: "KAFFEE", name: "Rabatt auf Kaffee", amountCents: -10 },
    ];
    const result = add({ items });
    if (result.status !== "added") throw new Error(result.status);
    expect(result.text).toContain('"Rabatt auf Kaffee"');
  });

  it("keeps the name and the category that the user gave to an article", () => {
    const items = [{ ...line, text: "KAFFEE", name: "Kafee", amountCents: 225 }];
    const result = add({ items });
    if (result.status !== "added") throw new Error(result.status);
    expect(JSON.parse(result.text)).toMatchObject({
      data: { purchases: [{}, {}, {}, { items: [{ name: "Kaffee", category: "drinks" }] }] },
    });
  });

  it("tells the AI what is wrong", () => {
    expect(problems({ date: "19.12.2026" })).toContain("date");
    expect(problems({ extra: 1 })).toContain("extra");
    expect(problems({ totalCents: 235 })).toContain("add up to 225 cents, but totalCents is 235");
    expect(problems({ date: "2027-01-19" })).toContain("in the future");
  });

  it("refuses a data file of another version", () => {
    expect(() =>
      addEntry(FILE.replace('"schemaVersion":1', '"schemaVersion":9'), ENTRY, SOURCE),
    ).toThrow();
  });
});

describe("instructions", () => {
  it("tell how to read a receipt, in cents", () => {
    expect(instructions).toContain("receipt of a supermarket");
    expect(instructions).toContain("whole cents");
    // The answer for the job has no such field.
    expect(instructions).not.toContain("no_receipt");
  });
});

describe("answerSchema", () => {
  it("has no fields that the job adds", () => {
    expect(JSON.stringify(answerSchema)).toContain('"totalCents"');
    expect(JSON.stringify(answerSchema)).not.toContain('"photo"');
  });
});
