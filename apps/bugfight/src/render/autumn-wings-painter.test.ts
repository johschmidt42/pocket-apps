import { fakeContext } from "./canvas-testing.ts";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { paintAdmiralWing, paintFrostWing } from "./autumn-wings-painter.ts";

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
