import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintAdmiralWing, paintFrostWing } from "./autumn-wings-painter.ts";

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

describe("the wings of the guests of the autumn garden", () => {
  it.each([
    { name: "the red admiral", paint: paintAdmiralWing },
    { name: "the winter moth", paint: paintFrostWing },
  ])("paints both sides of $name with the same shapes", ({ paint }) => {
    expect(paint(1).width).toBeGreaterThan(0);
    const right = painted.mock.calls.length;
    expect(right).toBeGreaterThan(20);
    painted.mockClear();
    paint(-1);
    expect(painted.mock.calls.length).toBe(right);
  });
});
