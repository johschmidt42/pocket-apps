import { Euler, Quaternion, Vector3 } from "three";
import { describe, expect, test } from "vitest";
import { anglesOf, NO_TURN, rolled, type Turn } from "./roll-turn.ts";

const RADIUS = 50;
/** Where the point `at` of a ball is after this turn. */
const placeOf = (turn: Turn, at: [number, number, number]) =>
  new Vector3(...at).applyQuaternion(new Quaternion(turn.x, turn.y, turn.z, turn.w)).toArray();

describe("the turn of a rolling ball", () => {
  test("moves its top with the ball", () => {
    // A quarter of a turn down the field: the top, which the player sees, is now at the front.
    const quarter = (Math.PI / 2) * RADIUS;
    const [x, y, z] = placeOf(rolled(NO_TURN, 0, -quarter, RADIUS), [0, 0, 1]);
    expect([x, y, z].map((value) => Math.round(value * 1000) / 1000 + 0)).toEqual([0, -1, 0]);
    const [right] = placeOf(rolled(NO_TURN, quarter, 0, RADIUS), [0, 0, 1]);
    expect(right).toBeCloseTo(1);
  });

  test("is the same after one way and after many small steps, and stays when the ball lies", () => {
    let small = NO_TURN;
    for (let step = 0; step < 100; step++) small = rolled(small, 1, -2, RADIUS);
    const large = rolled(NO_TURN, 100, -200, RADIUS);
    expect(small.x).toBeCloseTo(large.x);
    expect(small.y).toBeCloseTo(large.y);
    expect(small.w).toBeCloseTo(large.w);
    expect(rolled(small, 0, 0, RADIUS)).toBe(small);
  });

  test("gives the angles of the figures", () => {
    let turn = NO_TURN;
    for (const [x, y] of [
      [40, 10],
      [-90, 70],
      [20, -130],
    ] as const) {
      turn = rolled(turn, x, y, RADIUS);
      const same = new Quaternion().setFromEuler(new Euler(...anglesOf(turn), "XYZ"));
      // A quaternion and its negative are the same turn.
      expect(Math.abs(same.dot(new Quaternion(turn.x, turn.y, turn.z, turn.w)))).toBeCloseTo(1);
    }
  });
});
