import { describe, expect, test } from "vitest";
import { ANGRY, face, PROUD } from "./boss-face.ts";
import type { FigureInput } from "./model.ts";

/** The input of a figure at rest, at a moment without a blink. */
function input(mad = 0): FigureInput {
  return { time: 0.5, motion: "idle", motionTime: 0.5, lean: [0, 0], look: [0, 0], spots: 0, mad };
}

describe("the face of a boss", () => {
  test("is the same on both sides without its madness", () => {
    const pose = face(input(), PROUD);
    expect(pose["lid-left"]?.move?.[1]).toBeCloseTo(pose["lid-right"]?.move?.[1] ?? NaN);
    expect(pose["brow-left"]?.move?.[1]).toBeCloseTo(pose["brow-right"]?.move?.[1] ?? NaN);
  });

  test("in its madness, opens one eye wide under a high brow and shuts the other a little, with small pupils", () => {
    const calm = face(input(0), ANGRY);
    const mad = face(input(1), ANGRY);
    const height = (pose: typeof mad, name: string) => pose[name]?.move?.[1] ?? NaN;
    expect(height(mad, "lid-right")).toBeGreaterThan(height(calm, "lid-right"));
    expect(height(mad, "lid-left")).toBeLessThan(height(calm, "lid-left"));
    expect(height(mad, "brow-right")).toBeGreaterThan(height(calm, "brow-right"));
    expect(height(mad, "brow-left")).toBeLessThan(height(calm, "brow-left"));
    // A size is a number or a size for each axis: the pupils shrink on all axes the same.
    const size = (pose: typeof mad) => [pose["pupil-right"]?.grow ?? NaN].flat()[0] ?? NaN;
    expect(size(mad)).toBeLessThan(size(calm));
  });
});
