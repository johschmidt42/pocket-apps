import { describe, expect, it } from "vitest";
import { labelIcon } from "./label-icons.ts";

describe("labelIcon", () => {
  it.each([
    ["vegetarisch", "leaf"],
    ["Vegetarier", "leaf"],
    ["vegan", "vegan"],
    ["eiweißreich", "dumbbell"],
    ["High Protein", "dumbbell"],
    ["Schnell", "zap"],
    ["Suppe", "soup"],
    ["Backen", "cake"],
    ["fleischfrei", "leaf"],
    ["ohne Fleisch", "leaf"],
    ["glutenfrei", "wheatOff"],
    ["Low Carb", "wheatOff"],
    ["Süßkartoffel", "carrot"],
    ["Grillgemüse", "carrot"],
    ["Grill", "beef"],
    ["süß", "candy"],
    ["proteinarm", "tag"],
  ])("gives %s the icon %s", (label, icon) => {
    expect(labelIcon(label)).toBe(icon);
  });

  it("gives an unknown label a tag", () => {
    expect(labelIcon("Omas Rezept")).toBe("tag");
  });
});
