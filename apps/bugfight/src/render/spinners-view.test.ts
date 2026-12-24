import { InstancedMesh, type Mesh } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WAVES, type Wave } from "../content/waves.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createSpinnersView, type SpinnersView } from "./spinners-view.ts";

/** jsdom has no canvas: a fake one that takes each call and each property. */
function fakeCanvas() {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}

/** Runs the game in 30 pictures per second until `done`. */
function playUntil(view: SpinnersView, state: GameState, done: () => boolean, most = 20) {
  for (let frame = 0; frame < most * 30; frame++) {
    if (done()) return;
    for (let tick = 0; tick < TICKS_PER_SECOND / 30; tick++) step(state, NO_INPUT);
    view.update(state, 0.5, 1 / 30);
  }
  throw new Error("Not done.");
}

/** The number of the things that each group draws: the marks, the silk, the legs, the whips, the glue, and the slabs. */
function drawn(view: SpinnersView) {
  const count = (index: number) => {
    const mesh = view.object.children[index] as Mesh;
    const geometry = mesh.geometry as unknown as { instanceCount?: number };
    return mesh instanceof InstancedMesh ? mesh.count : (geometry.instanceCount ?? 0);
  };
  const [marks, silk, legs, whips, glue] = [0, 1, 2, 3, 4].map(count);
  return { marks, silk, legs, whips, glue, slabs: view.object.children.length > 5 ? count(5) : 0 };
}

function game(wave: Wave): GameState {
  const state = createState(3, wave);
  Object.assign(state.player, { x: 0, y: -140, spots: 1000 });
  return state;
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the spiders of the cave", () => {
  it("draws nothing without them", () => {
    const paint = fakeCanvas();
    const view = createSpinnersView();
    view.update(game(WAVES.ants), 1, 0.1);
    expect(view.object.children.every(({ visible }) => !visible)).toBe(true);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows a whip spider on its slab with two legs, the arc of its strike, and the whip", () => {
    const view = createSpinnersView();
    const state = game({ whipspiders: { count: 1, top: 385 } });
    const now = () => state.enemies[0]!.state;
    playUntil(view, state, () => now() === "feeling");
    // The slab and its shade; four strands.
    expect(drawn(view)).toEqual({ marks: 0, silk: 4, legs: 2, whips: 0, glue: 0, slabs: 2 });
    playUntil(view, state, () => now() === "coiling");
    expect(drawn(view)).toMatchObject({ marks: 1, legs: 2 });
    playUntil(view, state, () => now() === "cracking");
    expect(drawn(view)).toMatchObject({ marks: 1, legs: 1, whips: 1 });
    // The spider dies: its slab goes up without it.
    state.enemies = [];
    view.update(state, 1, 0.03);
    expect(drawn(view)).toMatchObject({ legs: 0, whips: 0, slabs: 2 });
    for (let frame = 0; frame < 60; frame++) view.update(state, 1, 0.03);
    // An empty batch keeps one empty picture.
    expect(drawn(view).slabs).toBeLessThan(2);
    view.reset();
    view.dispose();
  });

  it("shows the ropes, the line of the next ribbon, and the ribbon piece by piece", () => {
    const view = createSpinnersView();
    const state = game({ spitters: { count: 2, top: 415 } });
    const { spitter } = state.attacks;
    playUntil(view, state, () => state.enemies.every(({ state: now }) => now !== "waiting"));
    expect(drawn(view)).toMatchObject({ silk: 1, marks: 2, glue: 0 });
    playUntil(view, state, () => drawn(view).marks === 3);
    playUntil(view, state, () => (spitter.ribbons[0]?.flown ?? 0) > 200);
    expect(drawn(view).glue).toBeGreaterThan(2);
    view.dispose();
  });
});
