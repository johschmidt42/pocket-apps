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
});
