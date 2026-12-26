import type { InstancedBufferGeometry, Mesh } from "three";
import { describe, expect, test } from "vitest";
import { FROGHOPPER } from "../content/pests.ts";
import { WAVES, type Wave } from "../content/waves.ts";
import { createState, type Froghopper, type GameState } from "../sim/state.ts";
import { runFor, runUntil } from "../sim/testing.ts";
import { createPestsView, type PestsView } from "./pests-view.ts";

/** The kinds of the marks that the view draws now: 0 a shade, 1 soil, 2 a pounce, 3 foam. */
function marksOf(view: PestsView): { kind: number; size: number }[] {
  const mesh = view.object.children[0] as Mesh<InstancedBufferGeometry>;
  const { geometry } = mesh;
  const look = geometry.getAttribute("look");
  const place = geometry.getAttribute("place");
  return Array.from({ length: geometry.instanceCount }, (_, index) => ({
    kind: look.getX(index),
    size: place.getZ(index),
  }));
}
const kinds = (view: PestsView, kind: number) => marksOf(view).filter((mark) => mark.kind === kind);

function game(wave: Wave): GameState {
  const state = createState(1, wave);
  state.player.immortal = true;
  return state;
}

const hoppersOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Froghopper => enemy.kind === "froghopper");

describe("the picture of the pests on the floor", () => {
  test("shows nothing without pests", () => {
    const view = createPestsView();
    view.update(game(WAVES.mosquitoes), 0, 0.016);
    expect(marksOf(view)).toHaveLength(0);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  test("loose soil where a column of gnats comes up, and the shade of each gnat out of the soil", () => {
    const view = createPestsView();
    const state = game({ fungusgnats: { count: 6, top: 330 } });
    view.update(state, 0, 0.016);
    expect(marksOf(view)).toHaveLength(0);
    runUntil(state, () => state.attacks.fungusgnat.columns.length > 0, 2);
    runFor(state, 0.3);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 1)).toHaveLength(1);
    expect(kinds(view, 0)).toHaveLength(0);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state === "rising"), 2);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 0).length).toBeGreaterThan(0);
    expect(view.object.visible).toBe(true);
    view.dispose();
  });

  test("the shades of the potato beetles and their tomatoes, the mark of a smash, and the red stain", () => {
    const view = createPestsView();
    const state = game({ potatobeetles: { count: 3, top: 330 } });
    const { tomatoes, stains } = state.attacks.potatobeetle;
    expect(tomatoes).toHaveLength(0);
    expect(stains).toHaveLength(0);
    const tomato = () => state.attacks.potatobeetle.tomatoes[0];
    runUntil(state, () => tomato() !== undefined, 4);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 0)).toHaveLength(4);
    expect(kinds(view, 2)).toHaveLength(0);
    runUntil(state, () => tomato()?.state === "set", 12);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 2)).toHaveLength(1);
    runUntil(state, () => state.attacks.potatobeetle.stains.length > 0, 4);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 4)).toHaveLength(1);
    view.dispose();
  });

  test("the shade of a froghopper gets smaller in its leap; a pounce shows its goal; foam lies where it sat", () => {
    const view = createPestsView();
    const state = game({ froghoppers: { count: 1, top: 320 } });
    runUntil(state, () => hoppersOf(state)[0]?.state === "sitting", 3);
    view.update(state, 0.5, 0.016);
    const [sitting] = kinds(view, 0);
    const hopper = hoppersOf(state)[0]!;
    runUntil(
      state,
      () => hopper.state === "leaping" && hopper.stateTicks > hopper.leapTicks / 2,
      4,
    );
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 0)[0]!.size).toBeLessThan(sitting!.size);
    expect(kinds(view, 3)).toHaveLength(1);
    state.attacks.froghopper.pounceTicks = 0;
    runUntil(state, () => hopper.pounce, 5);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 2)).toHaveLength(1);
    runUntil(state, () => hopper.state === "leaping", 1);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 2)).toHaveLength(1);
    runFor(state, FROGHOPPER.foam.seconds + 3);
    view.update(state, 0.5, 0.016);
    expect(kinds(view, 2)).toHaveLength(0);
    view.dispose();
  });
});
