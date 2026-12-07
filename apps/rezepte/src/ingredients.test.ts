import { describe, expect, it } from "vitest";
import { formatAmount, formatIngredient, formatQuantity, parseIngredient } from "./ingredients.ts";

describe("parseIngredient", () => {
  it.each([
    ["200 g Mehl", { amount: 200, unit: "g", name: "Mehl" }],
    ["200g Mehl", { amount: 200, unit: "g", name: "Mehl" }],
    ["1,5 kg Kartoffeln", { amount: 1.5, unit: "kg", name: "Kartoffeln" }],
    ["1.5 l Milch", { amount: 1.5, unit: "l", name: "Milch" }],
    ["1.000 ml Wasser", { amount: 1000, unit: "ml", name: "Wasser" }],
    ["2 EL Öl", { amount: 2, unit: "EL", name: "Öl" }],
    ["1 Teelöffel Zucker", { amount: 1, unit: "TL", name: "Zucker" }],
    ["2 Prisen Salz", { amount: 2, unit: "Prise", name: "Salz" }],
    ["1 Pck. Backpulver", { amount: 1, unit: "Packung", name: "Backpulver" }],
    ["1 Dose Tomaten", { amount: 1, unit: "Dose", name: "Tomaten" }],
    ["1 Bund Petersilie", { amount: 1, unit: "Bund", name: "Petersilie" }],
    ["3 Stk. Paprika", { amount: 3, unit: "Stück", name: "Paprika" }],
    ["1/2 TL Zimt", { amount: 0.5, unit: "TL", name: "Zimt" }],
    ["½ Zitrone", { amount: 0.5, unit: null, name: "Zitrone" }],
    ["1½ l Brühe", { amount: 1.5, unit: "l", name: "Brühe" }],
    ["1 ½ TL Salz", { amount: 1.5, unit: "TL", name: "Salz" }],
    ["1 1/2 EL Öl", { amount: 1.5, unit: "EL", name: "Öl" }],
    ["2 Stücke Butter", { amount: 2, unit: "Stück", name: "Butter" }],
    ["2 Eier", { amount: 2, unit: null, name: "Eier" }],
    ["3Eier", { amount: 3, unit: null, name: "Eier" }],
  ])("reads %s", (line, expected) => {
    expect(parseIngredient(line)).toEqual(expected);
  });

  it("keeps a word that is no German unit in the name", () => {
    expect(parseIngredient("1 Cup Mehl")).toEqual({ amount: 1, unit: null, name: "Cup Mehl" });
  });

  it("reads a line without an amount as a name", () => {
    expect(parseIngredient("  Salz   nach Geschmack ")).toEqual({
      amount: null,
      unit: null,
      name: "Salz nach Geschmack",
    });
  });

  it.each(["2-3 Eier", "0 g Mehl", "1/0 Ei", "1,2,3 Eier", "200", "200 300 g Mehl", "1 1/0 Ei"])(
    "keeps %s as a name, without an amount",
    (line) => {
      expect(parseIngredient(line)).toEqual({ amount: null, unit: null, name: line });
    },
  );

  it("needs an amount before a unit", () => {
    expect(parseIngredient("Prise Salz")).toEqual({
      amount: null,
      unit: null,
      name: "Prise Salz",
    });
  });

  it("gives null for an empty line", () => {
    expect(parseIngredient("   ")).toBeNull();
  });
});

describe("formatAmount", () => {
  it.each([
    [2, "2"],
    [0.5, "½"],
    [0.25, "¼"],
    [1.75, "1¾"],
    [1.3, "1,3"],
    [1000, "1000"],
    [1 / 3, "0,33"],
  ])("shows %d as %s", (amount, text) => {
    expect(formatAmount(amount)).toBe(text);
  });
});

describe("formatQuantity", () => {
  it("shows the plural of a unit after an amount above 1", () => {
    expect(formatQuantity({ amount: 2, unit: "Prise", name: "Salz" })).toBe("2 Prisen");
    expect(formatQuantity({ amount: 3, unit: "Dose", name: "Bohnen" })).toBe("3 Dosen");
    expect(formatQuantity({ amount: 1, unit: "Packung", name: "Hefe" })).toBe("1 Packung");
    expect(formatQuantity({ amount: 3, unit: "EL", name: "Öl" })).toBe("3 EL");
  });

  it("shows only the amount without a unit, and nothing without an amount", () => {
    expect(formatQuantity({ amount: 2, unit: null, name: "Eier" })).toBe("2");
    expect(formatQuantity({ amount: null, unit: null, name: "Salz" })).toBe("");
    expect(formatQuantity({ amount: null, unit: "Bund", name: "Dill" })).toBe("Bund");
  });
});

describe("formatIngredient", () => {
  it.each(["200 g Mehl", "2 Prisen Salz", "1½ l Brühe", "2 Eier", "Salz nach Geschmack"])(
    "gives %s back after a parse",
    (line) => {
      const parsed = parseIngredient(line);
      expect(parsed && formatIngredient(parsed)).toBe(line);
    },
  );
});
