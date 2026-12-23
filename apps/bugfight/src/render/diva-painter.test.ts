import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintDivaBlossom, paintDivaPetal, paintDivaWing } from "./diva-painter.ts";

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

describe("the pictures of the Diva", () => {
  it.each(["fore", "hind"] as const)("paints her %s wings on both sides, gold and pale", (kind) => {
    const gold = shapesOf(() => paintDivaWing(kind, 1, false));
    expect(gold).toBeGreaterThan(20);
    expect(shapesOf(() => paintDivaWing(kind, -1, false))).toBe(gold);
    expect(shapesOf(() => paintDivaWing(kind, 1, true))).toBe(gold);
  });

  it("paints a blossom with its seeds, and one petal", () => {
    expect(shapesOf(paintDivaBlossom)).toBeGreaterThan(400);
    expect(shapesOf(paintDivaPetal)).toBeGreaterThan(5);
  });
});
