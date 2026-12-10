import { describe, expect, it } from "vitest";
import { VISIT } from "../sim/lesson.ts";
import { arrivalLeft } from "../sim/arrival.ts";
import { departGone, departPace } from "./shop-tree.ts";

describe("the flight at the shop", () => {
  it("brings the shop in with the ground: fast first, then it brakes and stops", () => {
    const { distance, seconds } = VISIT.approach;
    expect(arrivalLeft(0)).toBe(distance);
    expect(arrivalLeft(seconds / 2)).toBeCloseTo(distance / 2, 6);
    // It starts and stops softly: in the first and the last tenth, the ground goes only a little of its way.
    expect(distance - arrivalLeft(seconds / 10)).toBeLessThan(distance * 0.01);
    expect(arrivalLeft((seconds * 9) / 10)).toBeLessThan(distance * 0.01);
    expect(arrivalLeft(seconds)).toBe(0);
  });

  it("takes the shop away when Seven leaves it in the journey: it gets faster, then it keeps its speed", () => {
    const { ramp, speed } = VISIT.depart;
    expect(departGone(0)).toBe(0);
    expect(departGone(ramp)).toBeCloseTo((speed * ramp) / 2, 6);
    expect(departGone(ramp + 1) - departGone(ramp)).toBeCloseTo(speed, 6);
    expect(departPace(ramp / 2, 40)).toBeCloseTo(speed / 2 / 40, 6);
    expect(departPace(ramp * 3, 40)).toBeCloseTo(speed / 40, 6);
  });
});
