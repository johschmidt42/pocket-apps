import { beforeEach, describe, expect, it, vi } from "vitest";
import { KNIGHT_PLATES } from "../content/greenknight.ts";
import {
  paintDiscCrack,
  paintKnightCrest,
  paintKnightPlate,
  paintKnightShield,
  paintKnightSword,
  paintKnightWing,
} from "./greenknight-painter.ts";

/** A fake 2D canvas that counts the painted shapes: jsdom has none. A gradient takes its stops. */
function fakeContext(painted: () => void): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {
    ...{ fill: painted, fillRect: painted, stroke: painted, drawImage: painted },
  };
  const context = new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  return context as never;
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

describe("the pictures of the Green Knight", () => {
  it.each(KNIGHT_PLATES)("a worn %s has more cracks and scars than a whole one", (name) => {
    const [whole, cracked, worn] = ([0, 1, 2] as const).map((stage) =>
      shapesOf(() => paintKnightPlate(name, stage)),
    );
    expect(whole).toBeGreaterThan(5);
    expect(cracked).toBeGreaterThan(whole!);
    expect(worn).toBeGreaterThan(cracked!);
  });

  it("his shield cracks too", () => {
    expect(shapesOf(() => paintKnightShield(2))).toBeGreaterThan(
      shapesOf(() => paintKnightShield(0)),
    );
    expect(shapesOf(() => paintKnightShield(1))).toBeGreaterThan(5);
  });

  it("paints his wing covers, his sword, his crest and a crack in the disc", () => {
    expect(shapesOf(() => paintKnightWing(1))).toBe(shapesOf(() => paintKnightWing(-1)));
    expect(shapesOf(paintKnightSword)).toBeGreaterThan(5);
    expect(shapesOf(paintKnightCrest)).toBeGreaterThan(5);
    painted.mockClear();
    paintDiscCrack(fakeContext(painted));
    expect(painted.mock.calls.length).toBeGreaterThan(20);
  });
});
