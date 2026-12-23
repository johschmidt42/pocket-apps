import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  paintBikerBack,
  paintBikerForehead,
  paintBikerHole,
  paintBikerPost,
  paintBikerTank,
  paintBikerWing,
} from "./blackbiker-painter.ts";

/** A fake 2D canvas that counts the painted shapes: jsdom has none. A gradient takes its stops. */
function fakeContext(painted: () => void): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {
    ...{ fill: painted, fillRect: painted, stroke: painted, drawImage: painted },
  };
  return new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  }) as never;
}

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
