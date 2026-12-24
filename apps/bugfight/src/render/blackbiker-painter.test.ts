import { fakeContext } from "./canvas-testing.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  paintBikerBack,
  paintBikerForehead,
  paintBikerHole,
  paintBikerPost,
  paintBikerTank,
  paintBikerWing,
} from "./blackbiker-painter.ts";

const painted = vi.fn();

beforeEach(() => {
  painted.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext(painted));
});

/** The number of shapes that this picture paints. */
function shapesOf(paint: () => HTMLCanvasElement): number {
  painted.mockClear();
  expect(paint().width).toBeGreaterThan(0);
  return painted.mock.calls.length;
}

describe("the pictures of the Black Biker", () => {
  it.each(["fore", "hind"] as const)("paints its %s wings on both sides", (kind) => {
    for (const side of [1, -1] as const)
      expect(shapesOf(() => paintBikerWing(kind, side))).toBeGreaterThan(20);
  });

  it("paints the skin of its body", () => {
    for (const paint of [paintBikerBack, paintBikerTank, paintBikerForehead])
      expect(shapesOf(paint)).toBeGreaterThan(15);
  });

  it("paints the old post in two halves; a worn one has more cracks", () => {
    for (const side of [1, -1] as const) {
      const whole = shapesOf(() => paintBikerPost(side, false));
      expect(shapesOf(() => paintBikerPost(side, true))).toBeGreaterThan(whole);
    }
    expect(shapesOf(paintBikerHole)).toBeGreaterThan(5);
  });
});
