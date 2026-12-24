import { describe, expect, it } from "vitest";
import { FIGURES } from "../models/figures.ts";
import { TEXTS } from "./texts.ts";

describe("the texts of the figures", () => {
  it.each(["en", "de"] as const)("has a name and a text for each figure (%s)", (language) => {
    const { figureNames, figureInfos } = TEXTS[language];
    const without = FIGURES.map(({ name }) => name).filter(
      (name) => figureNames[name] === undefined || figureInfos[name] === undefined,
    );
    expect(without).toEqual([]);
  });
});
