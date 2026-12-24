import { fakeContext } from "./canvas-testing.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintCobraHead, paintWing } from "./atlasmoth-painter.ts";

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

describe("the pictures of the Atlas Moth", () => {
  it.each(["fore", "hind"] as const)(
    "paints its %s wings on both sides, whole and torn",
    (kind) => {
      const whole = shapesOf(() => paintWing(kind, 1, false));
      expect(whole).toBeGreaterThan(20);
      expect(shapesOf(() => paintWing(kind, -1, false))).toBe(whole);
      // A torn wing has its holes on top.
      expect(shapesOf(() => paintWing(kind, 1, true))).toBeGreaterThan(whole);
    },
  );

  it("paints the snake head at the tip of a fore wing, with its angry eyes", () => {
    expect(shapesOf(paintCobraHead)).toBeGreaterThan(15);
  });
});
