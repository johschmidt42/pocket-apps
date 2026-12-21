import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { FLYTRAP, GREENHOUSE_FLYTRAPS } from "../content/flytraps.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { snap } from "../sim/flytraps.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { paintFlytraps } from "./flytrap-painter.ts";
import { createFlytrapsView, opennessOf, snapSquash, type FlytrapsView } from "./flytraps-view.ts";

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

/** Runs the game and shows it in 15 pictures per second. */
function play(view: FlytrapsView, state: GameState, seconds: number, extra: SimEvent[] = []) {
  for (let frame = 0; frame < seconds * 15; frame++) {
    const events: SimEvent[] = frame === 0 ? [...extra] : [];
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

describe("the picture of the flytraps", () => {
  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createFlytrapsView();
    view.update(createState(1), 1, 0.1, []);
    expect(seen(view.floor)).toBe(0);
    expect(view.over.children).toHaveLength(0);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows the pots, the stalks and the heads that come with the floor, and the flecks of a snap", () => {
    const view = createFlytrapsView();
    const state = createState(1, { ...WAVES.ants, flytraps: GREENHOUSE_FLYTRAPS.potting });
    play(view, state, 0.5);
    const traps = state.flytraps.length;
    // The shadows of the pot and the head, the pot, the stalk and the head (two pictures while it changes).
    expect(seen(view.floor)).toBeGreaterThanOrEqual(5 * traps);
    const trap = state.flytraps[0]!;
    snap(state, trap, false);
    play(view, state, 0.3, [
      { type: "flytrap-snap", x: trap.headX, y: trap.headY, caught: 2, big: false, hungry: false },
    ]);
    expect(trap.phase).toBe("shut");
    const withFlecks = seen(view.floor);
    play(view, state, 1);
    // The flecks are gone.
    expect(seen(view.floor)).toBeLessThan(withFlecks);
    view.reset();
    view.dispose();
  });

  it("shows the lumps of a caught enemy and the mark of a hungry bite", () => {
    const view = createFlytrapsView();
    const state = createState(1, waveOfHazard("feeding"));
    play(view, state, 0.2);
    const [shut, hungry] = state.flytraps;
    Object.assign(shut!, { phase: "shut", ticks: 0, shutTicks: 600, caught: 3 });
    Object.assign(hungry!, { phase: "warning", ticks: 0, aim: { x: -500, y: 200 } });
    const before = seen(view.floor);
    view.update(state, 0, 1 / 60, []);
    // Three lumps in the shut trap, and the mark of the bite.
    expect(seen(view.floor)).toBeGreaterThanOrEqual(before + 4);
    view.dispose();
  });

  it("shows the sign of Feeding Time with the count, and hides it after the level", () => {
    const view = createFlytrapsView();
    const state = createState(1, waveOfHazard("feeding"));
    play(view, state, 0.2);
    expect(view.over.children).toHaveLength(1);
    const [sign] = view.over.children;
    state.feeding!.fed = 12;
    view.update(state, 0, 1 / 60, []);
    view.update(state, 0, 1 / 60, []);
    expect(view.over.children).toEqual([sign]);
    // At the goal, the sign is golden.
    state.feeding!.fed = 90;
    view.update(state, 0, 1 / 60, []);
    expect(view.over.children).toEqual([sign]);
    view.update(createState(1), 0, 1 / 60, []);
    expect(view.over.children).toHaveLength(0);
    // An empty batch keeps one sprite of the size 0 in each of the two batches.
    expect(seen(view.floor)).toBe(2);
    view.dispose();
  });

  it("opens and shuts the heads softly, with squash and stretch after a snap", () => {
    expect(opennessOf({ phase: "open", ticks: 0 })).toBe(1);
    expect(opennessOf({ phase: "warning", ticks: 9 })).toBe(1);
    expect(opennessOf({ phase: "shut", ticks: 9 })).toBe(0);
    const snapTicks = FLYTRAP.snapSeconds * TICKS_PER_SECOND;
    expect(opennessOf({ phase: "snapping", ticks: snapTicks / 2 })).toBeCloseTo(0.5, 5);
    expect(opennessOf({ phase: "opening", ticks: 1000 })).toBe(1);
    expect(snapSquash({ phase: "open", ticks: 0 })).toBe(0);
    expect(snapSquash({ phase: "snapping", ticks: snapTicks })).toBeCloseTo(-0.08, 5);
    expect(snapSquash({ phase: "shut", ticks: 0 })).toBeCloseTo(0.16, 5);
    expect(Math.abs(snapSquash({ phase: "shut", ticks: TICKS_PER_SECOND }))).toBeLessThan(0.01);
  });

  it("paints all pictures of the traps on one sheet", () => {
    expect(paintFlytraps()).toBeInstanceOf(HTMLCanvasElement);
  });
});
