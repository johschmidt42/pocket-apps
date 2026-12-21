import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintCobraHead, paintWing } from "./atlasmoth-painter.ts";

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
