import { expect, test } from "vitest";
import { shotsOnCaveThings, touchesCaveTarget, type CaveTarget } from "./cave-shots.ts";
import { createState } from "./state.ts";

/** A thing of the cave that notes the damage of each hit. */
function thing(x: number, y: number): { target: CaveTarget; damages: number[] } {
  const damages: number[] = [];
  return { target: { x, y, radius: 40, hit: (damage) => damages.push(damage) }, damages };
}

test("a stone hits one thing and is gone, and a stone that hits nothing flies on", () => {
  const state = createState(1);
  const { target, damages } = thing(0, 100);
  const stone = { x: 0, y: 70, radius: 6, damage: 20 };
  state.seeds = [stone, { ...stone, x: 300 }] as never;
  shotsOnCaveThings(state, () => [target], false);
  expect(damages).toEqual([20]);
  expect(state.seeds).toHaveLength(1);
});

test("a shot of the little firefly counts only where the level wants it", () => {
  const state = createState(1);
  const { target, damages } = thing(0, 100);
  const shot = { x: 0, y: 70, radius: 6, damage: 5, glow: { kind: "friend" } };
  state.seeds = [shot] as never;
  shotsOnCaveThings(state, () => [target], false);
  expect(damages).toEqual([]);
  shotsOnCaveThings(state, () => [target], true);
  expect(damages).toEqual([5]);
});

test("the burst of a special weapon hits all things near it, and the fluff hits one", () => {
  const state = createState(1);
  const things = [thing(0, 100), thing(120, 100), thing(700, 100)];
  state.specialBursts = [{ x: 0, y: 100, size: 1 }] as never;
  state.fluffs = [{ x: 700, y: 100, damage: 7 }] as never;
  shotsOnCaveThings(state, () => things.map(({ target }) => target), false);
  const [near, beside, far] = things.map(({ damages }) => damages);
  expect(near).toEqual(beside);
  expect(near?.[0]).toBeGreaterThan(100);
  expect(far).toEqual([7]);
  expect(state.fluffs).toHaveLength(0);
});

test("the burning glass hits the thing in its beam", () => {
  const state = createState(1);
  const [inside, outside] = [thing(20, 100), thing(300, 100)];
  state.beam = { x: 0, fromY: -300, toY: 450 } as never;
  shotsOnCaveThings(state, () => [outside.target, inside.target], false);
  expect(inside.damages).toHaveLength(1);
  expect(outside.damages).toHaveLength(0);
});

test("a special shot bursts at a thing", () => {
  const { target } = thing(0, 100);
  expect(touchesCaveTarget([target], { x: 0, y: 55 }, 10)).toBe(true);
  expect(touchesCaveTarget([target], { x: 0, y: 0 }, 10)).toBe(false);
});
