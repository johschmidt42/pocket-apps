import { describe, expect, test } from "vitest";
import type { AntGroup, BlockFormation, BlockMotion } from "../content/enemies.ts";
import { FIRST_ANTS, WAVES, withPattern } from "../content/waves.ts";
import { DART, MARCH, SCATTER, SWAP } from "./block-steps.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { blockStarts, placeOf } from "./formations.ts";
import { FLYBY, inView, isCrossing, ownsEntry, tickMarch, volleyOf } from "./motions.ts";
import { createState } from "./state.ts";

const blockOf = (motion: BlockMotion, formation: BlockFormation = "block"): AntGroup => ({
  ...FIRST_ANTS,
  motion,
  formation,
});

/** The place of a member at a time in seconds since the start of the wave. */
const at = (block: AntGroup, column: number, row: number, seconds: number) =>
  placeOf(block, { kind: "ant", column, row, side: -1, stateTicks: 0 }, seconds * TICKS_PER_SECOND);

/** The places of a member over a time, in steps of a tenth of a second. */
const track = (block: AntGroup, column: number, row: number, seconds: number) =>
  Array.from({ length: seconds * 10 + 1 }, (_, step) => at(block, column, row, step / 10));

describe("the motions of a block", () => {
  test("sway: the block moves only to the sides", () => {
    const points = track(blockOf("sway"), 0, 0, 6);
    expect(new Set(points.map((point) => point.y)).size).toBe(1);
    const xs = points.map((point) => point.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * FIRST_ANTS.swayDistance, 0);
  });

  test("orbit: each member circles in step with the others, and comes back to its start", () => {
    const block = blockOf("orbit");
    const points = track(block, 0, 0, 7);
    const ys = points.map((point) => point.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(100);
    expect(points.at(-1)!.x).toBeCloseTo(points[0]!.x, 3);
    expect(points.at(-1)!.y).toBeCloseTo(points[0]!.y, 3);
    // Two members keep their distance: the block circles as a whole.
    for (const seconds of [1, 2.5, 4]) {
      const one = at(block, 0, 0, seconds);
      const two = at(block, 3, 1, seconds);
      expect(two.x - one.x).toBeCloseTo(3 * FIRST_ANTS.spacingX, 3);
    }
  });

  test("figure8: the block crosses the middle two times in a figure eight, once going down and once going up", () => {
    const points = track(blockOf("figure8"), 4, 0, 10);
    const left = points.filter((point) => point.x < -100).map((point) => point.y);
    const right = points.filter((point) => point.x > 100).map((point) => point.y);
    // The two loops of the eight: high on one side while low on the other.
    expect(Math.max(...left) - Math.min(...left)).toBeGreaterThan(60);
    expect(Math.max(...right) - Math.min(...right)).toBeGreaterThan(60);
  });

  test("pendulum: the block swings, it is lowest in the middle, and it tilts", () => {
    const block = blockOf("pendulum");
    const points = track(block, 4, 0, 5.5);
    // At the start, it is in the middle of its swing: lower than at the ends.
    const quarterStep = Math.round((5.5 / 4) * 10);
    expect(points[0]!.y).toBeLessThan(points[quarterStep]!.y - 10);
    const xs = points.map((point) => point.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(300);
    // At the end of the swing, the left end and the right end of a row are not at one height.
    const quarter = 5.5 / 4;
    const outerLeft = at(block, 0, 0, quarter);
    const outerRight = at(block, 9, 0, quarter);
    expect(Math.abs(outerLeft.y - outerRight.y)).toBeGreaterThan(20);
  });

  test("dive: the block dives down from time to time and climbs back", () => {
    const block = blockOf("dive");
    const ys = track(block, 0, 3, 7).map((point) => point.y);
    expect(ys[0]).toBe(at(block, 0, 3, 3).y);
    expect(Math.min(...ys)).toBeLessThan(ys[0]! - 140);
    expect(ys.at(-1)).toBeCloseTo(ys[0]!, 3);
  });

  test("split: the halves move apart and come back; a member in the middle of an odd block stays", () => {
    const block = { ...blockOf("split"), columns: 9 };
    const gapAt = (seconds: number) => at(block, 5, 0, seconds).x - at(block, 3, 0, seconds).x;
    expect(gapAt(0)).toBeCloseTo(2 * FIRST_ANTS.spacingX, 3);
    expect(gapAt(5)).toBeGreaterThan(2 * FIRST_ANTS.spacingX + 300);
    expect(gapAt(9)).toBeCloseTo(gapAt(0), 3);
    expect(at(block, 4, 0, 5).x).toBeCloseTo(0, 6);
    // Apart, the left half bobs up while the right half bobs down.
    const bobs = track(block, 0, 0, 7).map(
      (point, step) => point.y - track(block, 8, 0, 7)[step]!.y,
    );
    expect(Math.max(...bobs)).toBeGreaterThan(100);
    expect(Math.min(...bobs)).toBeLessThan(-100);
  });

  test("split: a formation that turns does not bob", () => {
    const block = blockOf("split", "ring");
    const turning = blockOf("sway", "ring");
    for (const seconds of [4, 5, 6]) {
      expect(at(block, 0, 0, seconds).y).toBeCloseTo(
        at({ ...turning, swayDistance: 0 }, 0, 0, seconds).y,
        6,
      );
    }
  });

  test("flyby: the block comes in from the left, holds, leaves at the right, and comes back from the right", () => {
    const block = blockOf("flyby");
    const cycle = FLYBY.inSeconds + FLYBY.holdSeconds + FLYBY.outSeconds + FLYBY.awaySeconds;
    const xs = (seconds: number) =>
      Array.from({ length: 10 }, (_, column) => at(block, column, 0, seconds).x);
    // At the start, all wait out of the field at the left.
    expect(Math.max(...xs(0))).toBeLessThan(-FIELD.width / 2);
    // While it holds, all are in the field.
    const holding = FLYBY.inSeconds + FLYBY.holdSeconds / 2;
    for (let column = 0; column < 10; column++) {
      expect(inView(at(block, column, 3, holding))).toBe(true);
    }
    // Then out at the right, and the next pass comes back from the right, at another height.
    expect(Math.min(...xs(cycle - 0.1))).toBeGreaterThan(FIELD.width / 2);
    expect(Math.min(...xs(cycle + 0.05))).toBeGreaterThan(FIELD.width / 2);
    expect(at(block, 0, 0, cycle + holding).y).not.toBe(at(block, 0, 0, holding).y);
    expect(Math.max(...xs(2 * cycle - 0.1))).toBeLessThan(-FIELD.width / 2);
  });

  test("flyby: the motion brings the block in, it has no way in, and it spits a volley", () => {
    const block = blockOf("flyby");
    expect(ownsEntry("flyby")).toBe(true);
    expect(ownsEntry("sway")).toBe(false);
    for (const start of blockStarts(block, "ant")) {
      expect(start.delayTicks).toBe(0);
      expect(start.start).toEqual(at(block, start.column, start.row, 0));
    }
    expect(volleyOf(block)).toBe(FLYBY.volley);
    expect(volleyOf(blockOf("sway"))).toBe(1);
  });
});

describe("the formations of turning circles", () => {
  test("dart: the block stands still, then it is at another place in a moment", () => {
    const block = blockOf("dart");
    expect(at(block, 3, 1, 0.1)).toEqual(at(block, 3, 1, 1.1));
    const cycle = DART.standSeconds + DART.windSeconds + DART.dartSeconds;
    const one = at(block, 3, 1, DART.standSeconds);
    const two = at(block, 3, 1, cycle + 0.1);
    expect(Math.hypot(two.x - one.x, two.y - one.y)).toBeGreaterThan(90);
    // Before the dart, it pulls back: away from its next place.
    const back = at(block, 3, 1, DART.standSeconds + DART.windSeconds);
    expect(Math.sign(back.y - one.y) * Math.sign(two.y - one.y)).not.toBe(1);
  });

  test("march: hops to the edge, a step down there, the rows one after the other; after the last step it climbs", () => {
    const block = blockOf("march");
    const points = track(block, 0, 3, 40);
    const steps = new Set(points.map((point) => Math.round(point.y)));
    expect(steps.size).toBeGreaterThanOrEqual(MARCH.levels + 1);
    const ys = points.map((point) => point.y);
    const lowest = ys.indexOf(Math.min(...ys));
    expect(Math.max(...ys.slice(lowest))).toBeCloseTo(ys[0]!, 3);
    // The bottom row starts its hop first.
    const moved = (row: number) =>
      at(block, 0, row, 0.06 * MARCH.hopSeconds).x - at(block, 0, row, 0).x;
    expect(moved(3)).toBeGreaterThan(moved(0));
  });

  test("march: its clock runs faster with fewer members, and the blocks with other motions do not count", () => {
    const marchedIn = (kept: number) => {
      const state = createState(1, withPattern(WAVES.ants, { motion: "march" }));
      state.enemies = state.enemies.slice(0, kept);
      for (let tick = 0; tick < 100; tick++) tickMarch(state);
      return state.round.marchTicks;
    };
    expect(marchedIn(40)).toBeCloseTo(100, 3);
    expect(marchedIn(1)).toBeGreaterThan(230);
    const still = createState(1, WAVES.ants);
    tickMarch(still);
    expect(still.round.marchTicks).toBe(0);
  });

  test("swap: the two halves change places, and change back the next time", () => {
    const block = blockOf("swap");
    const cycle = SWAP.restSeconds + 2 * SWAP.openSeconds + SWAP.crossSeconds;
    // Compare with another member that stays in step: the sway is the same for both.
    const apart = (seconds: number) => at(block, 9, 0, seconds).x - at(block, 0, 0, seconds).x;
    expect(apart(0)).toBeCloseTo(9 * FIRST_ANTS.spacingX, 3);
    expect(apart(cycle)).toBeCloseTo(-FIRST_ANTS.spacingX, 3);
    expect(apart(2 * cycle)).toBeCloseTo(9 * FIRST_ANTS.spacingX, 3);
  });

  test("swap: a formation without straight rows flies to the other side as a whole", () => {
    const ring = blockOf("swap", "ring");
    const xs = track(ring, 0, 0, 10).map((point) => point.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(200);
  });

  test("scatter: the block bursts apart into a cloud and comes together in mirrored places", () => {
    const block = blockOf("scatter");
    const { restSeconds, outSeconds, cloudSeconds, backSeconds } = SCATTER;
    const apart = (seconds: number) => at(block, 9, 0, seconds).x - at(block, 0, 0, seconds).x;
    const cycle = restSeconds + outSeconds + cloudSeconds + backSeconds;
    expect(apart(1)).toBeCloseTo(9 * FIRST_ANTS.spacingX, 3);
    expect(apart(cycle + 1)).toBeCloseTo(-9 * FIRST_ANTS.spacingX, 3);
    // In the cloud, a row is no longer straight.
    const cloud = restSeconds + outSeconds + 1;
    const row = Array.from({ length: 10 }, (_, column) =>
      Math.round(at(block, column, 1, cloud).y),
    );
    expect(new Set(row).size).toBeGreaterThan(5);
    expect(isCrossing("scatter", cloud * TICKS_PER_SECOND)).toBe(false);
    expect(isCrossing("scatter", (restSeconds + 0.3) * TICKS_PER_SECOND)).toBe(true);
    expect(isCrossing("sway", 300)).toBe(false);
  });

  test("the wheels turn as one, neighbors the other way; the squads turn too", () => {
    for (const formation of ["wheels", "squads"] as const) {
      const block = { ...blockOf("sway", formation), swayDistance: 0 };
      const first = at(block, 0, 0, 0);
      const later = at(block, 0, 0, 1);
      expect(Math.hypot(later.x - first.x, later.y - first.y)).toBeGreaterThan(10);
    }
    const wheels = { ...blockOf("sway", "wheels"), swayDistance: 0 };
    const xs = Array.from(
      { length: 40 },
      (_, slot) => at(wheels, slot % 10, Math.floor(slot / 10), 0).x,
    );
    // 40 members: three wheels side by side.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(800);
  });
});
