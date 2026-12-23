import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SEEDHEAD } from "../content/seedheads.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { isRipe, shake } from "../sim/seedheads.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createSeedheadsView, nodOf, swellOf, type SeedheadsView } from "./seedheads-view.ts";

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

/** Runs the game and shows it in 30 pictures per second. */
function play(view: SeedheadsView, state: GameState, seconds: number, extra: SimEvent[] = []) {
  for (let frame = 0; frame < seconds * 30; frame++) {
    const events: SimEvent[] = frame === 0 ? [...extra] : [];
    for (let tick = 0; tick < TICKS_PER_SECOND / 30; tick++) events.push(...step(state, NO_INPUT));
    view.update(state, 0.5, 1 / 30, events);
  }
}

const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
/** The number of the sprites that show: a batch has one mesh for many of them. */
function seen(object: Object3D): number {
  const own = isMesh(object) ? object.count : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the ripe heads", () => {
  it("paints nothing in other places", () => {
    const paint = fakeCanvas();
    const view = createSeedheadsView();
    view.update(createState(1), 1, 0.1, []);
    expect(seen(view.floor)).toBe(0);
    expect(paint).not.toHaveBeenCalled();
    view.reset();
    view.dispose();
  });

  it.each(["sunflower", "dandelion"] as const)(
    "shows the heads, the seeds of a fan and the husks, and then they are gone: %s",
    (look) => {
      const view = createSeedheadsView();
      const state = createState(1, { ...WAVES.ants, seedheads: { first: 0, look } });
      play(view, state, 0.1);
      const heads = state.seedheads.length;
      // Two shadows, the leaf, the stalk, the light, the crown and the disc of each head.
      expect(seen(view.floor)).toBeGreaterThanOrEqual(7 * heads);
      const calm = seen(view.over);
      const events: SimEvent[] = [];
      shake(state.seedheads.find(isRipe)!, { x: 0, y: 1 }, events);
      play(view, state, 0.2, events);
      // Each seed has two pale copies behind it.
      expect(seen(view.over)).toBeGreaterThan(calm + SEEDHEAD.seeds);
      play(view, state, 0.3, [{ type: "seedhead-hit", look, x: 0, y: 0 }]);
      state.enemies = [];
      state.headSeeds = [];
      view.reset();
      view.update(state, 0.5, 1 / 30, []);
      expect(seen(view.over)).toBeLessThanOrEqual(1);
      // In the next place, no head is left.
      state.seedheads = [];
      view.update(state, 0.5, 1 / 30, []);
      expect(seen(view.floor)).toBeLessThanOrEqual(1);
      view.dispose();
    },
  );

  it("nods with the stone, swings back, and pops softly when it is ripe again", () => {
    const nodTicks = SEEDHEAD.nodSeconds * TICKS_PER_SECOND;
    expect(nodOf({ phase: "ripe", ticks: 9 })).toBe(0);
    expect(nodOf({ phase: "nodding", ticks: nodTicks })).toBeCloseTo(1, 5);
    expect(nodOf({ phase: "empty", ticks: 0 })).toBeCloseTo(1, 5);
    expect(Math.abs(nodOf({ phase: "empty", ticks: 400 }))).toBeLessThan(0.01);
    expect(swellOf({ phase: "nodding", ticks: nodTicks })).toBeLessThan(0);
    expect(swellOf({ phase: "empty", ticks: 0 })).toBeGreaterThan(0.1);
    expect(swellOf({ phase: "ripe", ticks: 10 })).toBeGreaterThan(0.03);
    expect(Math.abs(swellOf({ phase: "ripe", ticks: 600 }))).toBeLessThan(0.001);
  });
});
