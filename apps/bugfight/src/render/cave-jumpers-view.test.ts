import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { WAVES } from "../content/waves.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { threadEnd } from "../sim/trapdoors.ts";
import { createCaveJumpersView } from "./cave-jumpers-view.ts";

/** The number of marks of each kind: 0 a shade, 1 a lid, 2 a trip thread, 3 a feeler, 4 an arrow. */
function kindsOf(state: GameState): number[] {
  const view = createCaveJumpersView();
  view.update(state, 0.5, 0.016);
  const { geometry } = view.object.children[0] as Mesh<InstancedBufferGeometry>;
  const look = geometry.getAttribute("look");
  const kinds = [0, 0, 0, 0, 0];
  for (let index = 0; index < geometry.instanceCount; index++) kinds[look.getX(index)]! += 1;
  expect(view.object.visible).toBe(geometry.instanceCount > 0);
  view.dispose();
  return kinds;
}

function game(wave: "springtails" | "cavecrickets" | "trapdoors" | "ants"): GameState {
  const state = createState(1, WAVES[wave]);
  state.player.immortal = true;
  state.player.y = -400;
  return state;
}
const someIs = (state: GameState, now: string) => () =>
  state.enemies.some((enemy) => enemy.state === now);

describe("the marks of the springtails, the cave crickets and the trapdoor spiders", () => {
  test("nothing for the other enemies", () => {
    const state = game("ants");
    runFor(state, 2);
    expect(kindsOf(state)).toEqual([0, 0, 0, 0, 0]);
  });

  test("a shade for each springtail in the field", () => {
    const state = game("springtails");
    expect(kindsOf(state)[0]).toBe(0);
    runFor(state, 3);
    expect(kindsOf(state)[0]).toBe(state.enemies.length);
  });

  test("the feelers of the cave crickets, and the arrows of their leap", () => {
    const state = game("cavecrickets");
    runFor(state, 1.6);
    expect(kindsOf(state)[3]).toBeGreaterThan(1);
    expect(kindsOf(state)[4]).toBe(0);
    runUntil(state, someIs(state, "crouching"), 8);
    const warned = kindsOf(state)[4]!;
    expect(warned).toBeGreaterThan(10);
    runUntil(state, someIs(state, "leaping"), 2);
    runFor(state, 0.5);
    // The leap eats its arrows.
    expect(kindsOf(state)[4]).toBeLessThan(warned);
  });

  test("a lid with its trip threads, and the line of the leap at Seven", () => {
    const state = game("trapdoors");
    state.attacks.trapdoor.ticks = Infinity;
    runFor(state, 2);
    const [shades, lids, threads] = kindsOf(state);
    expect(shades).toBe(0);
    expect(threads).toBe(lids! * 7);
    runUntil(state, someIs(state, "lurking"), 2);
    const spider = state.enemies.find((enemy) => enemy.kind === "trapdoor")!;
    const end = threadEnd(spider, 0);
    Object.assign(state.player, { x: spider.x + end.x, y: spider.y + end.y });
    runUntil(state, () => spider.state === "trembling", 1);
    expect(kindsOf(state)[4]).toBeGreaterThan(1);
    runUntil(state, () => spider.state === "dazed", 3);
    const out = kindsOf(state);
    expect(out[0]).toBeGreaterThan(0);
    // The thread of silk between the spider and its burrow.
    expect(out[2]).toBeGreaterThan(out[1]! * 7);
  });
});
