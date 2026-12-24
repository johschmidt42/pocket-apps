import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  paintWatchCrystal,
  paintWatchmanBelly,
  paintWatchmanBrow,
  paintWatchmanHead,
  paintWatchmanNeck,
  paintWatchmanShell,
  paintWatchStump,
} from "./watchman-painter.ts";

/** A fake 2D canvas that counts the painted shapes: jsdom has none. A gradient takes its stops. */
function fakeContext(painted: () => void): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = { fill: painted, stroke: painted };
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

describe("the pictures of the Blind Watchman", () => {
  it.each([
    ["shell", paintWatchmanShell, 60],
    ["belly", paintWatchmanBelly, 15],
    ["neck", paintWatchmanNeck, 6],
    ["head", paintWatchmanHead, 8],
    ["right brow", () => paintWatchmanBrow(1), 4],
    ["left brow", () => paintWatchmanBrow(-1), 4],
    ["crystal", paintWatchCrystal, 150],
    ["stump", paintWatchStump, 100],
  ] as const)("paints the %s with many soft shapes", (_name, paint, least) => {
    expect(paint().width).toBeGreaterThan(0);
    expect(painted.mock.calls.length).toBeGreaterThan(least);
  });
});
