import { fakeContext } from "./canvas-testing.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintCountBridge, paintCountPillars, paintCountShade } from "./count-cave-painter.ts";
import {
  paintCountBack,
  paintCountBatWing,
  paintCountEar,
  paintCountFace,
  paintCountMothWing,
  paintCountWing,
  paintCountWrap,
} from "./count-painter.ts";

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

describe("the pictures of the Count", () => {
  it.each([
    ["arm", "back"],
    ["arm", "cape"],
    ["hand", "back"],
    ["hand", "cape"],
  ] as const)("paints the %s of his wings (%s) on both sides, whole and torn", (part, lining) => {
    const whole = shapesOf(() => paintCountWing(part, lining, false, 1));
    expect(whole).toBeGreaterThan(20);
    expect(shapesOf(() => paintCountWing(part, lining, false, -1))).toBe(whole);
    // A torn wing has its holes on top.
    expect(shapesOf(() => paintCountWing(part, lining, true, 1))).toBeGreaterThan(whole);
  });

  it("paints his closed cape, his ears, his fur and his face", () => {
    for (const side of [1, -1] as const) {
      expect(shapesOf(() => paintCountWrap(side))).toBeGreaterThan(20);
      expect(shapesOf(() => paintCountEar(side))).toBeGreaterThan(12);
    }
    expect(shapesOf(paintCountBack)).toBeGreaterThan(5);
    expect(shapesOf(paintCountFace)).toBeGreaterThan(12);
  });

  it("paints the wings of the small bats and of the herald moths", () => {
    for (const side of [1, -1] as const) {
      expect(shapesOf(() => paintCountBatWing(side))).toBeGreaterThan(3);
      expect(shapesOf(() => paintCountMothWing(side))).toBeGreaterThan(20);
    }
  });

  it("paints his stage: the bridge, the pillars in three states, and the soft bats", () => {
    expect(shapesOf(paintCountBridge)).toBeGreaterThan(60);
    expect(shapesOf(paintCountPillars)).toBeGreaterThan(60);
    expect(shapesOf(paintCountShade)).toBe(3 * 14);
  });
});
