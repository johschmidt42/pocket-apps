import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  IRON_HEATS,
  paintIronBall,
  paintIronBelly,
  paintIronCracks,
  paintIronDisc,
  paintIronHusk,
  paintIronPlate,
} from "./iron-painter.ts";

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
  const context = fakeContext(painted);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
});

/** The number of shapes that this picture paints. */
function shapesOf(paint: () => HTMLCanvasElement): number {
  painted.mockClear();
  expect(paint().width).toBeGreaterThan(0);
  return painted.mock.calls.length;
}

describe("the pictures of the Iron Woodlouse", () => {
  it.each(["plate", "head", "tail"] as const)(
    "paints its %s in iron and fresh after the moult",
    (form) => {
      expect(shapesOf(() => paintIronPlate(form, false))).toBeGreaterThan(3);
      expect(shapesOf(() => paintIronPlate(form, true))).toBeGreaterThan(3);
    },
  );

  it("paints its ball in three heats, its belly, a disc and the two halves of its old shell", () => {
    for (const heat of IRON_HEATS) expect(shapesOf(() => paintIronBall(heat))).toBeGreaterThan(3);
    expect(shapesOf(paintIronBelly)).toBeGreaterThan(3);
    expect(shapesOf(paintIronDisc)).toBeGreaterThan(3);
    expect(shapesOf(() => paintIronHusk(false))).toBeGreaterThan(3);
    expect(shapesOf(() => paintIronHusk(true))).toBeGreaterThan(3);
  });

  it.each([1, 2, 3])("paints the cracks of stage %i", (stage) => {
    expect(paintIronCracks(stage).width).toBeGreaterThan(0);
  });
});
