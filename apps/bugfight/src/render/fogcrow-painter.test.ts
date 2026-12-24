import { beforeEach, describe, expect, it, vi } from "vitest";
import { CROW_TREASURE } from "../content/fogcrow.ts";
import {
  paintCrowArm,
  paintCrowBack,
  paintCrowBare,
  paintCrowHand,
  paintCrowHeadSide,
  paintCrowHeadTop,
  paintCrowIris,
  paintCrowLid,
  paintCrowLower,
  paintCrowShade,
  paintCrowTail,
  paintCrowThing,
  paintCrowUpper,
  paintCrowWing,
  paintDownFeather,
  paintLooseFeather,
  paintSoftCrowShade,
} from "./fogcrow-painter.ts";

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
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext(painted));
});

/** The number of shapes that this picture paints. */
function shapesOf(paint: () => HTMLCanvasElement): number {
  painted.mockClear();
  expect(paint().width).toBeGreaterThan(0);
  return painted.mock.calls.length;
}

describe("the pictures of the Fog Crow", () => {
  it.each([
    paintCrowWing,
    paintCrowArm,
    paintCrowHand,
    paintCrowHeadSide,
    paintCrowUpper,
    paintCrowLower,
    paintCrowLid,
  ])("paints a part of each side: $name", (paint) => {
    const right = shapesOf(() => paint(1));
    expect(right).toBeGreaterThan(3);
    expect(shapesOf(() => paint(-1))).toBe(right);
  });

  it.each([
    paintCrowTail,
    paintCrowBack,
    paintCrowBare,
    paintCrowHeadTop,
    paintCrowIris,
    paintLooseFeather,
    paintDownFeather,
    paintCrowShade,
    paintSoftCrowShade,
  ])("paints one picture: $name", (paint) => {
    expect(shapesOf(paint)).toBeGreaterThan(5);
  });

  it.each(CROW_TREASURE)("paints her shiny thing: %s", (thing) => {
    expect(shapesOf(() => paintCrowThing(thing))).toBeGreaterThan(4);
  });
});
