import { describe, expect, it } from "vitest";
import { SEVEN_COLORS } from "../content/seven-colors.ts";
import { SEVEN_LOOKS } from "../content/seven-looks.ts";
import { SEVEN_CRANK_WHEEL, TOP_PART_NAMES } from "./attachments.ts";
import { partNames, type Part } from "./model.ts";
import { WEAPON_PARTS } from "./seven.ts";
import { sevenFigure } from "./seven-looks.ts";

/**
 * The parts that the game and the views use by name: the weapons, the tops of the barrel and the acorn cap. A new
 * thing on Seven goes on both looks with the same name. (Each look loses its own spots in its own pose.)
 */
const SHARED_PARTS = [
  ...Object.values(WEAPON_PARTS).flat(),
  ...Object.values(TOP_PART_NAMES),
  SEVEN_CRANK_WHEEL,
  "cap",
];

/** The color of the first part with this name. */
function colorOf(part: Part, name: string): string | undefined {
  if (part.name === name) return part.color;
  for (const child of part.parts ?? []) {
    const color = colorOf(child, name);
    if (color !== undefined) return color;
  }
  return undefined;
}

describe("the looks of Seven", () => {
  it("keeps the red and the black of the classic look in each color", () => {
    const classic = (color: "red" | "black-yellow") => sevenFigure("classic", color).spec.root;
    expect(colorOf(classic("red"), "elytron-right")).toBe("#e0241b");
    expect(colorOf(classic("black-yellow"), "elytron-right")).toBe("#1b1b22");
    expect(colorOf(sevenFigure("new", "black-yellow").spec.root, "elytron-right")).toBe("#1c1b1f");
  });

  it.each(SEVEN_LOOKS)("has the parts that the game uses by name in the look %s", (look) => {
    const names = partNames(sevenFigure(look, "red").spec.root);
    expect(SHARED_PARTS.filter((name) => !names.includes(name))).toEqual([]);
  });

  it("has the same motions in both looks", () => {
    const motions = SEVEN_LOOKS.map((look) =>
      sevenFigure(look, "red").motions.map(({ name }) => name),
    );
    expect(motions[1]).toEqual(motions[0]);
  });

  it.each(SEVEN_LOOKS)("has each color in the look %s, with the same parts", (look) => {
    const red = partNames(sevenFigure(look, "red").spec.root);
    for (const color of SEVEN_COLORS) {
      const figure = sevenFigure(look, color);
      expect(figure.name).toBe("seven");
      expect(partNames(figure.spec.root)).toEqual(red);
    }
  });
});
