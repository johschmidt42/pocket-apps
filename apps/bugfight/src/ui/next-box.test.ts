import { describe, expect, it } from "vitest";
import { nextBox, type Box } from "./next-box.ts";

describe("the next box in a direction", () => {
  const box = (left: number, top: number): Box => ({ left, top, width: 100, height: 40 });
  // Three buttons in a row, and one under the middle button.
  const from = box(200, 0);
  const boxes = [box(0, 0), box(400, 0), box(200, 100), box(600, 0)];

  it("is the near one straight in the direction", () => {
    expect(nextBox(from, boxes, "right")).toBe(1);
    expect(nextBox(from, boxes, "left")).toBe(0);
    expect(nextBox(from, boxes, "down")).toBe(2);
  });

  it("is -1 when there is none in the direction", () => {
    expect(nextBox(from, boxes, "up")).toBe(-1);
  });

  it("is a box straight in the direction before a nearer box at the side", () => {
    const straight = box(200, 300);
    const aside = box(450, 150);
    expect(nextBox(from, [aside, straight], "down")).toBe(1);
  });

  it("is a box in the same row before a box above it that is nearer: the workshop, from Continue to the right", () => {
    const main = { left: 355, top: 656, width: 267, height: 79 };
    const above = { left: 691, top: 462, width: 87, height: 87 };
    const inRow = { left: 1001, top: 598, width: 87, height: 87 };
    expect(nextBox(main, [above, inRow], "right")).toBe(1);
  });

  it("measures from the edges: a tall box just under it comes before a small box further down", () => {
    const top = box(0, 0);
    const lower = box(0, 150);
    const tall = { left: 0, top: 60, width: 100, height: 600 };
    expect(nextBox(top, [lower, tall], "down")).toBe(1);
  });

  it("takes a box beside it, a little in the direction, if no box lies past the edge", () => {
    const beside = { left: 310, top: 10, width: 100, height: 40 };
    expect(nextBox(from, [beside], "down")).toBe(0);
    expect(nextBox(from, [beside], "right")).toBe(0);
  });

  it("goes straight down in a grid whose cards touch, also from a card that grew with the focus (the talismans)", () => {
    // The measures of the talismans at 1280 × 720: cards of 113 × 76 pixels, 112 pixels apart.
    const card = (column: number, row: number): Box => ({
      left: 359 + 112 * column,
      top: 188 + 83 * row,
      width: 113,
      height: 76,
    });
    const cards = [0, 1, 2, 3, 4].map((column) => card(column, 1));
    const grown = { left: 575, top: 184, width: 129, height: 84 };
    expect(nextBox(grown, cards, "down")).toBe(2);
    expect(nextBox(card(0, 0), cards, "down")).toBe(0);
    expect(nextBox(card(4, 0), cards, "down")).toBe(4);
  });
});
