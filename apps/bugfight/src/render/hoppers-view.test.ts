import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { pushClickBeetle } from "../sim/clickbeetles.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { createHoppersView } from "./hoppers-view.ts";

/** The number of marks of each kind: 0 a shade, 1 the band of a course, 2 a winged shade, 3 a lane, 4 a ring. */
function kindsOf(state: GameState): number[] {
  const view = createHoppersView();
  view.update(state, 0.5, 0.016);
  const { geometry } = view.object.children[0] as Mesh<InstancedBufferGeometry>;
  const look = geometry.getAttribute("look");
  const kinds = [0, 0, 0, 0, 0];
  for (let index = 0; index < geometry.instanceCount; index++) kinds[look.getX(index)]! += 1;
  expect(view.object.visible).toBe(geometry.instanceCount > 0);
  view.dispose();
  return kinds;
}

function game(wave: "locusts" | "clickbeetles" | "ants"): GameState {
  const state = createState(1, WAVES[wave]);
  state.player.immortal = true;
  return state;
}

describe("the marks of the locusts and the click beetles on the floor", () => {
  test("nothing for the other enemies", () => {
    const state = game("ants");
    runFor(state, 2);
    expect(kindsOf(state)).toEqual([0, 0, 0, 0, 0]);
  });

  test("the shade of the flock runs along its course, then each locust has its own", () => {
    const state = game("locusts");
    runFor(state, 0.9);
    const [, early, winged] = kindsOf(state);
    expect(early).toBeGreaterThan(3);
    expect(winged).toBeGreaterThan(3);
    runFor(state, 0.4);
    expect(kindsOf(state)[1]).toBeGreaterThan(early!);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "chewing"), 8);
    const kinds = kindsOf(state);
    expect(kinds[0]).toBeGreaterThan(0);
    expect(kinds[2]).toBeGreaterThan(5);
  });

  test("the lane of a dive, and the ring of a click", () => {
    const state = game("clickbeetles");
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "aiming"), 5);
    expect(kindsOf(state)[3]).toBe(1);
    const beetle = state.enemies.find((enemy) => enemy.kind === "clickbeetle")!;
    pushClickBeetle(beetle, 1000);
    runUntil(state, () => beetle.state === "bending", 6);
    const kinds = kindsOf(state);
    expect(kinds[4]).toBeGreaterThan(0);
    expect(kinds[0]).toBeGreaterThan(1);
  });
});
