import { describe, expect, it } from "vitest";
import { slugWords, uniqueName } from "./file-names.ts";

describe("file names", () => {
  it("writes words without umlauts, accents and signs", () => {
    expect(slugWords("Bücher, Größe & Café!")).toEqual(["buecher", "groesse", "cafe"]);
    expect(slugWords("  ")).toEqual([]);
  });

  it("adds a number to a name that another file has", () => {
    const taken = new Set(["a.pdf", "a-2.pdf"]);
    expect(uniqueName("a", "pdf", taken)).toBe("a-3.pdf");
    expect(uniqueName("b", "pdf", taken)).toBe("b.pdf");
  });
});
