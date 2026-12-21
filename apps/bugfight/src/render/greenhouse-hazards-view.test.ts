import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { HEAT } from "../content/heat.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import {
  createGreenhouseHazardsView,
  type GreenhouseHazardsView,
} from "./greenhouse-hazards-view.ts";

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

/** Runs the game and shows it in 15 pictures per second. `more`: events that come in each picture too. */
function play(
  view: GreenhouseHazardsView,
  state: GameState,
  seconds: number,
  more: SimEvent[] = [],
) {
  for (let frame = 0; frame < seconds * 15; frame++) {
    const events: SimEvent[] = [...more];
    for (let tick = 0; tick < TICKS_PER_SECOND / 15; tick++) events.push(...step(state, NO_INPUT));
    view.update(state, 0.5, 1 / 15, events);
  }
}
const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
/** The number of the sprites that show: a batch has one mesh for many of them. */
function seen(object: Object3D): number {
  if (!object.visible) return 0;
  const own = isMesh(object) ? object.count : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the hazards of the greenhouse", () => {
  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createGreenhouseHazardsView();
    view.update(createState(1), 1, 0.1, []);
    expect(seen(view.floor)).toBe(0);
    expect(seen(view.over)).toBe(0);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows the nozzle, the dots of its warning, the clouds and the coughs of the pests", () => {
    const view = createGreenhouseHazardsView();
    const state = createState(1, waveOfHazard("poison"));
    // The first nozzle warns at second 2.
    play(view, state, 2.4);
    expect(seen(view.floor)).toBeGreaterThan(3);
    expect(seen(view.over)).toBeGreaterThan(0);
    const [nozzle] = state.attacks.sprayer.nozzles;
    const cough: SimEvent = { type: "pest-poisoned", x: 0, y: 0 };
    const puff: SimEvent = { type: "sprayer-puff", x: nozzle?.place ?? 0, y: 380, pattern: "puff" };
    play(view, state, 2, [cough, puff]);
    expect(state.attacks.sprayer.clouds.length).toBeGreaterThan(0);
    expect(seen(view.over)).toBeGreaterThan(4);
    // The other rails and patterns.
    play(view, state, 30);
    expect(seen(view.over)).toBeGreaterThan(4);
    view.reset();
    view.dispose();
  });

  it("shows the drops and their spots in each step, the splash of a drop that bursts, and the shade of the cloud", () => {
    const view = createGreenhouseHazardsView();
    const state = createState(1, waveOfHazard("heat"));
    play(view, state, 0.5);
    expect(seen(view.over)).toBeGreaterThan(0);
    // The first spot gets warm, then hot, then it burns.
    play(view, state, HEAT.steps.form + HEAT.steps.warm + 0.5);
    const hot = seen(view.floor);
    expect(hot).toBeGreaterThan(1);
    play(view, state, HEAT.steps.hot);
    expect(seen(view.floor)).toBeGreaterThanOrEqual(hot);
    const [drop] = state.attacks.sun.drops;
    const hit: SimEvent = { type: "roof-drop-hit", x: drop?.x ?? 0, y: drop?.y ?? 0 };
    const burst: SimEvent = { type: "roof-drop-burst", x: 0, y: 300, heat: 2 };
    const cover: SimEvent = { type: "sun-covered", x: 0, y: 0 };
    play(view, state, 1, [hit, burst]);
    // Seven stands in a burning spot: he smokes.
    if (drop !== undefined) Object.assign(state.player, { x: drop.x, y: drop.y - HEAT.lift });
    play(view, state, 0.3);
    // The shade of the cloud: nine soft pictures.
    play(view, state, 1, [cover]);
    expect(seen(view.over)).toBeGreaterThan(9);
    view.reset();
    view.dispose();
  });
});
