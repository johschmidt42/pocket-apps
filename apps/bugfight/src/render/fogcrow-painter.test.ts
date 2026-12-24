import { fakeContext } from "./canvas-testing.ts";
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
