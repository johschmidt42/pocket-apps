import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { createState, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { createHuntersView, type HuntersView } from "./hunters-view.ts";

type Mark = { place: number[]; look: number[] };

/** The marks of one of the three draw calls: 0 under the enemies, 1 the rings, 2 over the enemies. */
function marksOf(view: HuntersView, layer: 0 | 1 | 2): Mark[] {
  const { geometry } = view.object.children[layer] as Mesh<InstancedBufferGeometry>;
  const read = (name: string, index: number) =>
    [0, 1, 2, 3].map((part) => geometry.getAttribute(name).getComponent(index, part));
  return Array.from({ length: geometry.instanceCount }, (_, index) => ({
    place: read("place", index),
    look: read("look", index),
  }));
}
/** The marks of this kind (`look.x`). */
const kinds = (view: HuntersView, layer: 0 | 2, kind: number) =>
  marksOf(view, layer).filter(({ look }) => look[0] === kind);

function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  return state;
}

describe("the picture of the hunters of the sunflower field", () => {
  test("shows nothing without them", () => {
    const view = createHuntersView();
    view.update(game(WAVES.mosquitoes), 1, 0.016);
    for (const layer of [0, 1, 2] as const) expect(marksOf(view, layer)).toHaveLength(0);
    expect(view.object.children.every(({ visible }) => !visible)).toBe(true);
    view.dispose();
  });

  test("draws each petal with a shade; a hit shows, and a curled one gets shorter", () => {
    const view = createHuntersView();
    const state = game({ crabspiders: { count: 2, top: 330 } });
    runUntil(state, () => state.attacks.crabspider.petals.length === 2, 6);
    view.update(state, 1, 0.016);
    const petals = kinds(view, 0, 1);
    expect(petals).toHaveLength(2);
    expect(petals[0]!.look[3]).toBe(0);
    const [first] = state.attacks.crabspider.petals;
    first!.hitTicks = 0;
    first!.curlTicks = 40;
    view.update(state, 1, 0.016);
    const curled = kinds(view, 0, 1)[0]!;
    expect(curled.look[2]).toBeGreaterThan(0);
    expect(curled.look[3]).toBe(1);
    expect(curled.place[2]!).toBeLessThan(petals[0]!.place[2]!);
    view.dispose();
  });

  test("the line of a robber fly goes to the place of its aim; fixed, it shows the whole way", () => {
    const view = createHuntersView();
    const state = game({ robberflies: { count: 1, top: 330 } });
    const [fly] = state.enemies;
    runUntil(state, () => fly!.state === "hovering", 4);
    view.update(state, 1, 0.016);
    expect(marksOf(view, 2)).toHaveLength(0);
    runUntil(state, () => fly!.state === "aiming", 4);
    runFor(state, 0.4);
    view.update(state, 1, 0.016);
    const [aim] = kinds(view, 2, 0);
    const [goal] = kinds(view, 2, 1);
    expect(aim!.look[2]).toBe(0);
    expect(goal!.place[0]).toBeCloseTo(state.player.x, 0);
    runUntil(state, () => fly!.state === "locked", 2);
    view.update(state, 1, 0.016);
    const [locked] = kinds(view, 2, 0);
    expect(locked!.look[2]).toBe(1);
    expect(locked!.place[2]!).toBeGreaterThan(aim!.place[2]!);
    // The mark stays inside the strike, also when his place is past its end.
    if (fly!.kind !== "robberfly") throw new Error("No robber fly.");
    fly!.leadX = 5000;
    view.update(state, 1, 0.016);
    expect(kinds(view, 2, 1)[0]!.place[0]).toBeCloseTo(fly!.endX, 0);
    view.dispose();
  });

  test("a cicada sits on a stalk with a leaf, shivers before its song, and its rings grow", () => {
    const view = createHuntersView();
    const state = game({ cicadas: { count: 2, top: 350 } });
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "swelling"), 6);
    runFor(state, 0.4);
    view.update(state, 1, 0.016);
    expect(kinds(view, 0, 2)).toHaveLength(state.attacks.cicada.stalks.length);
    expect(kinds(view, 0, 3)).toHaveLength(state.attacks.cicada.stalks.length);
    expect(kinds(view, 2, 2)).toHaveLength(1);
    expect(marksOf(view, 1)).toHaveLength(0);
    runUntil(state, () => state.attacks.cicada.rings.length === 1, 2);
    view.update(state, 1, 0.016);
    const [young] = marksOf(view, 1);
    runFor(state, 0.4);
    view.update(state, 1, 0.016);
    const [ring] = marksOf(view, 1);
    expect(ring!.place[2]!).toBeGreaterThan(young!.place[2]!);
    expect(ring!.look[3]!).toBeGreaterThan(young!.look[3]!);
    state.attacks.cicada.rings[0]!.brokenTicks = 30;
    view.update(state, 1, 0.016);
    expect(marksOf(view, 1)[0]!.look[3]!).toBeLessThan(1);
    const [cicada] = state.enemies;
    cicada!.state = "fleeing";
    view.update(state, 1, 0.016);
    expect(kinds(view, 0, 0).length).toBeGreaterThan(0);
    view.dispose();
  });
});
