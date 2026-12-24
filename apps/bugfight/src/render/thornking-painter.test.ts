import { beforeEach, describe, expect, it, vi } from "vitest";
import { createThornsLook, thornsGeometry } from "./thorn-cover.ts";
import {
  paintRakeHandle,
  paintRakeHead,
  paintThornApple,
  paintThornBelly,
  paintThornFace,
  paintThornHusk,
  paintThornLeaf,
  paintThornSkirt,
  paintThornThings,
  thornLeafTexture,
} from "./thornking-painter.ts";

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

describe("the pictures of the Thorn King", () => {
  it.each([
    ["fur", paintThornSkirt, 500],
    ["face", paintThornFace, 1000],
    ["belly", paintThornBelly, 800],
    ["apple", paintThornApple, 40],
    ["leaf", () => paintThornLeaf(1), 15],
    ["husk", paintThornHusk, 5],
    ["head of the rake", paintRakeHead, 40],
    ["handle of the rake", paintRakeHandle, 50],
    ["things in the air", paintThornThings, 100],
  ] as const)("the %s has many strokes of the brush", (_, paint, least) => {
    expect(paint().width).toBeGreaterThan(0);
    expect(painted.mock.calls.length).toBeGreaterThan(least);
  });

  it("paints the leaves of the heap one time", () => {
    expect(thornLeafTexture()).toBe(thornLeafTexture());
  });
});

describe("his spines and his leaves", () => {
  it("are one shape with many copies: all figures share it", () => {
    expect(thornsGeometry("spines").instanceCount).toBeGreaterThan(1000);
    expect(thornsGeometry("heap").instanceCount).toBeGreaterThan(300);
    expect(thornsGeometry("spines")).toBe(thornsGeometry("spines"));
  });

  it("show a pose: the waves, the ball and the flash", () => {
    const { material, show } = createThornsLook("spines");
    const pose = {
      ...{ time: 2, quills: 0.4, curl: 0.5, roll: 3, shiver: 0.1, glow: 1, cover: 0, dug: 0 },
    };
    show({ ...pose, waves: [{ at: 0.3, turn: 1 }] }, 0.7);
    expect(material.uniforms.quills?.value).toBe(0.4);
    expect(material.uniforms.flash?.value).toBe(0.7);
    expect(material.uniforms.waves?.value).toMatchObject({ x: 0.3, y: 1 });
    show({ ...pose, waves: [] }, 0);
    // No wave: its crest is far away from his body.
    const far: unknown = material.uniforms.waves?.value;
    expect(far).toMatchObject({ x: 9, z: 9 });
  });
});
