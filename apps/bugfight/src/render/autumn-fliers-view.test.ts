import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { createAutumnFliersView } from "./autumn-fliers-view.ts";

/** The number of marks of each kind: 0 a shade, 1 a star, 2 a hole, 3 a ring, 4 an arrow, 5 a scent. */
function kindsOf(state: GameState): number[] {
  const view = createAutumnFliersView();
  view.update(state, 0.5, 0.016);
  const { geometry } = view.object.children[0] as Mesh<InstancedBufferGeometry>;
  const look = geometry.getAttribute("look");
  const kinds = [0, 0, 0, 0, 0, 0];
  for (let index = 0; index < geometry.instanceCount; index++) kinds[look.getX(index)]! += 1;
  expect(view.object.visible).toBe(geometry.instanceCount > 0);
  view.dispose();
  return kinds;
}

function game(wave: "admirals" | "acornweevils" | "wintermoths" | "ants"): GameState {
  const state = createState(1, WAVES[wave]);
  state.player.immortal = true;
  state.player.y = -400;
  return state;
}
const someIs = (state: GameState, now: string) => () =>
  state.enemies.some((enemy) => enemy.state === now);

describe("the marks of the red admirals, the acorn weevils and the winter moths", () => {
  test("nothing for the other enemies", () => {
    const state = game("ants");
    runFor(state, 2);
    expect(kindsOf(state)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  test("a shade for each admiral in the field", () => {
    const state = game("admirals");
    expect(kindsOf(state)[0]).toBe(0);
    runFor(state, 4);
    expect(kindsOf(state)[0]).toBe(state.enemies.length);
  });

  test("a hole and a ring for each top. A stuck snout has only its hole", () => {
    const state = game("acornweevils");
    runUntil(state, someIs(state, "boring"), 6);
    runFor(state, 0.2);
    const [, , holes, rings] = kindsOf(state);
    expect(holes).toBeGreaterThan(0);
    expect(rings).toBe(holes);
    runUntil(state, someIs(state, "spinning"), 2);
    expect(kindsOf(state)[3]).toBeGreaterThan(0);
    runUntil(state, someIs(state, "stuck"), 6);
    const stuck = kindsOf(state);
    expect(stuck[2]).toBeGreaterThan(stuck[3]!);
  });

  test("the arrows of an acorn that rolls next", () => {
    const state = game("acornweevils");
    state.attacks.acornweevil.ticks = Infinity;
    runUntil(state, someIs(state, "aiming"), 8);
    expect(kindsOf(state)[4]).toBeGreaterThan(5);
  });

  test("the stars of the winter moths, and the scent of a female that calls", () => {
    const state = game("wintermoths");
    runUntil(state, () => state.attacks.wintermoth.stars.length > 2, 6);
    expect(kindsOf(state)[1]).toBe(state.attacks.wintermoth.stars.length);
    const calls = () =>
      state.enemies.some((enemy) => enemy.kind === "wintermothfemale" && enemy.callTicks > 0);
    runUntil(state, calls, 9);
    runFor(state, 0.4);
    expect(kindsOf(state)[5]).toBeGreaterThan(0);
  });
});
