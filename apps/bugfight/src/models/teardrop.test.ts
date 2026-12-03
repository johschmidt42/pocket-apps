import { expect, it } from "vitest";
import { teardropTip } from "./teardrop.ts";

it("puts the cone of the tip on the ball so that it touches the ball all around, with its point at the top", () => {
  const tip = teardropTip(10, 2);
  const base = tip.middle - tip.length / 2;
  // The base circle of the cone lies on the ball.
  expect(base * base + tip.radius * tip.radius).toBeCloseTo(100, 6);
  // The point is 2 radii over the middle of the ball.
  expect(tip.middle + tip.length / 2).toBeCloseTo(20, 6);
  // The side of the cone is a tangent: it is at a right angle to the radius of the ball where it touches it.
  const side = { x: -tip.radius, y: tip.length };
  expect(side.x * tip.radius + side.y * base).toBeCloseTo(0, 6);
});
