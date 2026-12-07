import { describe, expect, it } from "vitest";
import { cleanText, countText } from "./text.ts";

describe("cleanText", () => {
  it("removes outer spaces and joins inner spaces", () => {
    expect(cleanText("  rote \t Linsen  ")).toBe("rote Linsen");
  });
});

describe("countText", () => {
  it("uses the singular only for one", () => {
    expect(countText(1, "Zutat", "Zutaten")).toBe("1 Zutat");
    expect(countText(0, "Zutat", "Zutaten")).toBe("0 Zutaten");
    expect(countText(3, "Zutat", "Zutaten")).toBe("3 Zutaten");
  });
});
