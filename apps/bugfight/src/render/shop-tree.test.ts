import { describe, expect, it } from "vitest";
import { VISIT } from "../sim/lesson.ts";
import { approachLeft, approachPace, departGone, departPace } from "./shop-tree.ts";

describe("the flight at the shop", () => {
  it("brings the shop in with the ground: fast first, then it brakes and stops", () => {
    expect(approachLeft(0)).toBe(VISIT.approach.distance);
    expect(approachLeft(VISIT.approach.seconds)).toBe(0);
    expect(approachPace(0, 30)).toBe(0);
    expect(approachPace(VISIT.approach.seconds / 2, 30)).toBeGreaterThan(1);
    expect(approachPace(VISIT.approach.seconds, 30)).toBe(0);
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
