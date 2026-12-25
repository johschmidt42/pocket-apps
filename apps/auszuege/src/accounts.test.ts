import { describe, expect, it } from "vitest";
import {
  cleanNumber,
  findAccount,
  formatNumber,
  isIban,
  isSameAccount,
  renameAccount,
  shortNumber,
} from "./accounts.ts";
import { DEPOT, SAVINGS, testData } from "./test-data.ts";

describe("the number of an account", () => {
  it("is cleaned and shown in groups", () => {
    expect(cleanNumber("de02 1203 0000")).toBe("DE0212030000");
    expect(formatNumber(SAVINGS.number)).toBe("DE02 1203 0000 0000 2020 51");
    expect(formatNumber("7001234567")).toBe("7001234567");
    expect([shortNumber("7001234567"), shortNumber("")]).toEqual(["…4567", ""]);
  });

  it("has the right check digits", () => {
    expect(isIban("DE89370400440532013000")).toBe(true);
    // Two digits in the wrong order.
    expect(isIban("DE89370400440532010300")).toBe(false);
    expect(isIban("202051")).toBe(false);
  });
});

describe("the same account", () => {
  it.each([
    ["the same IBAN", {}, true],
    ["the number in the IBAN", { number: "0000202051" }, true],
    ["another IBAN", { number: "DE89370400440532013000" }, false],
    ["the same number at another bank", { number: "202051", bank: "ING" }, false],
    ["no number, but the bank and the kind", { number: "", bank: " dkb " }, true],
    ["no number and another kind", { number: "", kind: "giro" as const }, false],
    ["a depot with the same number", { kind: "depot" as const }, false],
  ])("%s", (_name, change, same) => {
    expect(isSameAccount(SAVINGS, { ...SAVINGS, ...change })).toBe(same);
  });

  it("can have hidden digits, written in two ways", () => {
    const card = { ...SAVINGS, kind: "card" as const, number: "499898XXXXXX1234" };
    expect(isSameAccount(card, { ...card, number: "499898******1234" })).toBe(true);
    expect(isSameAccount(card, { ...card, number: "499898******1235" })).toBe(false);
  });

  it("is found in the data, and gets a new name", () => {
    const data = testData();
    expect(findAccount(data.accounts, { ...DEPOT, number: "" })?.id).toBe("a2");
    expect(findAccount(data.accounts, { ...DEPOT, bank: "DKB" })?.id).toBe("a2");
    expect(findAccount(data.accounts, { ...DEPOT, number: "1" })).toBeNull();
    // Two accounts without a number: the app does not guess. With a number, the exact one wins.
    const twins = [{ ...SAVINGS, id: "x", number: "" }, SAVINGS];
    expect(findAccount(twins, { ...SAVINGS, number: "" })).toBeNull();
    expect(findAccount(twins, SAVINGS)?.id).toBe("a1");
    const names = renameAccount(data, "a2", "Altes Depot").accounts.map(({ name }) => name);
    expect(names).toEqual(["Tagesgeld", "Altes Depot"]);
  });
});
