import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { throwOffLeg } from "../sim/craneflies.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor } from "../sim/testing.ts";
import { createIvyGuestsView } from "./ivy-guests-view.ts";

/** The number of the marks of each kind: 0 a shade, 1 a ball, 2 a leg, and 3 the shade over a ball. */
function kindsOf(state: GameState): number[] {
  const view = createIvyGuestsView();
  view.update(state, 0.5, 0.016);
  const kinds = [0, 0, 0, 0];
  for (const child of view.object.children) {
    const { geometry } = child as Mesh<InstancedBufferGeometry>;
    const look = geometry.getAttribute("look");
    for (let index = 0; index < geometry.instanceCount; index++) kinds[look.getX(index)]! += 1;
    expect(child.visible).toBe(geometry.instanceCount > 0);
  }
  view.dispose();
  return kinds;
}

function game(wave: "ivybees" | "craneflies" | "ants"): GameState {
  const state = createState(1, WAVES[wave]);
  Object.assign(state.player, { immortal: true, y: -400 });
  return state;
}

describe("the marks of the ivy bees and the crane flies", () => {
  test("nothing for the other enemies", () => {
    const state = game("ants");
    runFor(state, 2);
    expect(kindsOf(state)).toEqual([0, 0, 0, 0]);
  });

  test("a dark middle and a shade for each ball, and a shade for each bee in the air", () => {
    const state = game("ivybees");
    expect(kindsOf(state)).toEqual([0, 0, 0, 0]);
    state.attacks.ivybee.ticks = Infinity;
    runFor(state, 3);
    expect(kindsOf(state)).toEqual([2, 2, 0, 2]);
    state.attacks.ivybee.ticks = 1;
    runFor(state, 0.1);
    expect(kindsOf(state)[0]).toBe(7);
    // Without her bees, a female has no ball.
    state.enemies = state.enemies.filter((enemy) => enemy.kind === "ivybee" && enemy.core);
    runFor(state, 0.1);
    expect(kindsOf(state)).toEqual([2, 0, 0, 0]);
  });

  test("a shade for each crane fly, and the legs on the floor", () => {
    const state = game("craneflies");
    expect(kindsOf(state)[0]).toBe(0);
    runFor(state, 9);
    const fly = state.enemies.find((enemy) => enemy.kind === "cranefly")!;
    fly.struck = 0;
    throwOffLeg(state, fly, []);
    const [shades, , legs] = kindsOf(state);
    expect(shades).toBe(state.enemies.length);
    expect(legs).toBe(state.shedLegs.length);
  });
});
