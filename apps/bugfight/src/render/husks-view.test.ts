import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HUSK } from "../content/husks.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { crackHusk } from "../sim/husks.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createHusksView, huskSwell, manTurn, nutSquash, type HusksView } from "./husks-view.ts";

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
function play(view: HusksView, state: GameState, seconds: number, extra: SimEvent[] = []) {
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

describe("the picture of the chestnut husks", () => {
  it("paints nothing in other places", () => {
    const paint = fakeCanvas();
    const view = createHusksView();
    view.update(createState(1), 1, 0.1, [{ type: "wave-cleared" }]);
    expect(seen(view.floor)).toBe(0);
    expect(paint).not.toHaveBeenCalled();
    view.reset();
    view.dispose();
  });

  it("shows the husks, the chestnut man with his arms and his hat, and a plain chestnut", () => {
    const view = createHusksView();
    const state = createState(1, { ...WAVES.beetles, husks: { first: 0 } });
    state.player.immortal = true;
    play(view, state, 0.1);
    // Two shadows, two leaves, the twig and the ball of each husk.
    expect(seen(view.floor)).toBeGreaterThanOrEqual(6 * state.husks.length);
    const calm = seen(view.over);
    const events: SimEvent[] = [];
    const husk = state.husks[0]!;
    crackHusk(husk, { x: 0, y: 1 }, HUSK.cracks[2], events);
    play(view, state, HUSK.openSeconds + 0.1, events);
    expect(husk.phase).toBe("open");
    // His light with its trail, his shadow, four limbs, his body, his face and his hat, and the bits of the husk.
    expect(seen(view.over)).toBeGreaterThan(calm + 12);
    play(view, state, 0.2, [
      { type: "chestnut-knock", x: 0, y: 0, hits: 3, man: true },
      { type: "chestnut-knock", x: 0, y: 0, hits: 1, man: false },
    ]);
    const nut = state.huskNuts[0]!;
    // Tired: he waves.
    Object.assign(nut, { bounces: 0, x: 0, y: 0 });
    state.enemies = [];
    state.husks = [];
    view.reset();
    view.update(state, 1, 1 / 30, []);
    // No light and no trail: the shadow, four limbs, the body, the face and the hat.
    expect(seen(view.over)).toBe(8);
    Object.assign(nut, { man: false, spotX: 0, spotY: 0.6, spotZ: 0.8 });
    view.update(state, 1, 1 / 30, []);
    // The shadow, the body, the pale spot and the gloss.
    expect(seen(view.over)).toBe(4);
    nut.spotZ = -0.8;
    view.update(state, 1, 1 / 30, []);
    expect(seen(view.over)).toBe(3);
    view.dispose();
  });

  it("dents at a stone, swells before it opens, and pops", () => {
    expect(huskSwell({ phase: "closed", ticks: 900, pushTicks: 0 })).toBeLessThan(0);
    expect(huskSwell({ phase: "closed", ticks: 900, pushTicks: 900 })).toBeCloseTo(0, 3);
    const last = HUSK.openSeconds * TICKS_PER_SECOND;
    expect(huskSwell({ phase: "opening", ticks: last, pushTicks: last })).toBeCloseTo(0.24, 3);
    expect(huskSwell({ phase: "open", ticks: 0, pushTicks: 0 })).toBeCloseTo(0.3, 3);
  });

  it("a chestnut is flat at a knock and long out of its husk. The man turns over once", () => {
    expect(nutSquash({ knockTicks: 0, ticks: 50 })).toBeGreaterThan(0.3);
    expect(nutSquash({ knockTicks: 0, ticks: 0 })).toBeLessThan(-0.3);
    expect(nutSquash({ knockTicks: 200, ticks: 300 })).toBeCloseTo(0, 3);
    expect(manTurn({ knockTicks: 0, knockX: 1 })).toBeCloseTo(Math.PI * 2, 3);
    expect(manTurn({ knockTicks: 0, knockX: -1 })).toBeCloseTo(-Math.PI * 2, 3);
    expect(Math.abs(manTurn({ knockTicks: 100, knockX: 1 }))).toBeLessThan(0.3);
  });
});
