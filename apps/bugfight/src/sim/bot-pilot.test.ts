import { describe, expect, it } from "vitest";
import { createPilot, isUnderTarget, near, type Danger } from "./bot-pilot.ts";
import type { Point } from "./enemy-helpers.ts";
import { createState } from "./state.ts";

const GOAL = { x: 200, y: 0 };

/** A state with Seven in the middle, and a pilot with these dangers. */
function pilotWith(dangers: { now: Danger[] }, doing?: () => string) {
  const state = createState(1, {});
  Object.assign(state.player, { x: 0, y: 0 });
  const pilot = createPilot<Point>({
    bossOf: () => ({ x: 0, y: 300 }),
    goalOf: () => GOAL,
    dangersOf: () => dangers.now,
    reaches: [60, 130, 220],
    ahead: 0.48,
    lookSeconds: 0.24,
    ...(doing === undefined ? {} : { doing }),
  });
  return { state, pilot };
}

describe("the pilot for a large boss", () => {
  it("does nothing without the boss", () => {
    const pilot = createPilot<Point>({
      bossOf: () => undefined,
      goalOf: () => GOAL,
      dangersOf: () => [],
      reaches: [60],
      ahead: 0.48,
      lookSeconds: 0.24,
    });
    expect(pilot(createState(1, {}))).toBeUndefined();
  });

  it("flies to its goal when nothing is in the way", () => {
    const { state, pilot } = pilotWith({ now: [] });
    expect(pilot(state)).toEqual(GOAL);
  });

  it("looks for another place when something hits the goal", () => {
    const { state, pilot } = pilotWith({ now: [(at) => near(at, GOAL, 90)] });
    const place = pilot(state)!;
    expect(near(place, GOAL, 90)).toBe(false);
  });

  it("looks again after a while, or at once when the boss does something new", () => {
    const dangers: { now: Danger[] } = { now: [] };
    let act = "rests";
    const { state, pilot } = pilotWith(dangers, () => act);
    expect(pilot(state)).toEqual(GOAL);
    dangers.now = [(at) => near(at, GOAL, 90)];
    expect(pilot(state)).toEqual(GOAL);
    act = "strikes";
    expect(pilot(state)).not.toEqual(GOAL);
  });

  it("fires under a part of the boss, and not beside it", () => {
    const { state } = pilotWith({ now: [] });
    expect(isUnderTarget(state, [{ x: 20, y: 200, radius: 30 }], "mantis")).toBe(true);
    expect(isUnderTarget(state, [{ x: 90, y: 200, radius: 30 }], "mantis")).toBe(false);
    expect(isUnderTarget(state, [{ x: 0, y: -200, radius: 30 }], "mantis")).toBe(false);
  });
});
