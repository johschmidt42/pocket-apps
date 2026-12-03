import { Color } from "three";
import { expect, it } from "vitest";
import { particleLookOf, type Burst } from "./particles.ts";

const BURST: Burst = {
  count: 1,
  colors: [new Color("#ffffff")],
  slowest: 0,
  fastest: 0,
  size: 1,
  seconds: 1,
};
const glowing = new Color("#ffd36b").multiplyScalar(3);

it("chooses the look of a burst from its motion and its colors", () => {
  // What rises is a puff: steam, smoke, stink.
  expect(particleLookOf({ ...BURST, fall: -120 })).toBe("puff");
  // What glows in all its colors is a spark.
  expect(particleLookOf({ ...BURST, colors: [glowing, glowing] })).toBe("spark");
  // All else is a chip: splinters, leaves, paper, also a burst with only some glowing colors.
  expect(particleLookOf({ ...BURST, fall: 300 })).toBe("chip");
  expect(particleLookOf({ ...BURST, colors: [glowing, new Color("#1b1b22")] })).toBe("chip");
});

it("keeps the look that a burst sets", () => {
  expect(particleLookOf({ ...BURST, look: "star", colors: [glowing] })).toBe("star");
  expect(particleLookOf({ ...BURST, look: "dot", fall: 400 })).toBe("dot");
});
