import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  paintWeaverBack,
  paintWeaverChest,
  paintWeaverCocoon,
  paintWeaverLeg,
  paintWeaverling,
  paintWeaverlingLegs,
  paintWeaverNet,
  paintWeaverRiders,
} from "./greatweaver-painter.ts";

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

describe("the pictures of the Great Weaver", () => {
  it.each([
    ["her back", paintWeaverBack, 60],
    ["her chest", paintWeaverChest, 20],
    ["a thigh", () => paintWeaverLeg("femur"), 10],
    ["a shin", () => paintWeaverLeg("tibia"), 10],
    ["a foot", () => paintWeaverLeg("tarsus"), 10],
    ["the young on her back", () => paintWeaverRiders(0), 60],
    ["a net", paintWeaverNet, 20],
    ["a cocoon", paintWeaverCocoon, 15],
    ["one of her young", paintWeaverling, 6],
    ["its legs", () => paintWeaverlingLegs(0), 4],
  ] as const)("paints %s with many strokes", (_, paint, least) => {
    const picture = paint();
    expect(picture.width).toBeGreaterThan(0);
    expect(picture.height).toBeGreaterThan(0);
    expect(painted.mock.calls.length).toBeGreaterThanOrEqual(least);
  });

  it("paints both layers of the young and both sets of the legs", () => {
    expect(paintWeaverRiders(1).width).toBe(paintWeaverRiders(0).width);
    expect(paintWeaverlingLegs(1).width).toBe(paintWeaverlingLegs(0).width);
  });
});
