import { describe, expect, test } from "vitest";
import { leafNymph } from "./leafnymph.ts";
import type { FigureInput } from "./model.ts";

const INPUT: FigureInput = {
  time: 1.2,
  motion: "egg",
  motionTime: 0.1,
  lean: [0, 0],
  look: [0, 0],
  spots: 0,
};

/** The size of a part in the pose, as one number (1 without a change). */
function growOf(input: FigureInput, part: string): number {
  const grow = leafNymph.pose(input).parts[part]?.grow ?? 1;
  return typeof grow === "number" ? grow : grow[1];
}

describe("the egg of the Walking Leaf and its nymph", () => {
  test("an egg hides its nymph, and its cracks grow while it gets ripe", () => {
    expect(growOf({ ...INPUT, ripe: 0.1 }, "nymph")).toBe(0);
    expect(growOf({ ...INPUT, ripe: 0.1 }, "crack-2")).toBe(0);
    expect(growOf({ ...INPUT, ripe: 1 }, "crack-2")).toBe(1);
  });

  test("a hit and a death show the egg while it is not ripe, and the nymph after it hatched", () => {
    for (const motion of ["hit", "death"]) {
      expect(growOf({ ...INPUT, motion, ripe: 0.5 }, "nymph")).toBe(0);
      expect(growOf({ ...INPUT, motion, ripe: 1 }, "egg")).toBe(0);
    }
    expect(leafNymph.pose({ ...INPUT, motion: "hit", motionTime: 0 }).flash).toBeGreaterThan(0);
  });
});
