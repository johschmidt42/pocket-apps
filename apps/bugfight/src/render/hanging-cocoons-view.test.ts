import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HANGING_COCOON, type CocoonGuest } from "../content/hanging-cocoons.ts";
import { WAVES } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { hitCocoon, isClosed } from "../sim/hanging-cocoons.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import {
  createHangingCocoonsView,
  kickOf,
  poseOf,
  type HangingCocoonsView,
} from "./hanging-cocoons-view.ts";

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
function play(view: HangingCocoonsView, state: GameState, seconds: number, extra: SimEvent[] = []) {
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

function game(guest: CocoonGuest): GameState {
  const state = createState(2, { ...WAVES.whipspiders, cocoons: { first: 0, guests: [guest] } });
  state.player.spots = 1000;
  return state;
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the hanging cocoons", () => {
  it("paints nothing in other places", () => {
    const paint = fakeCanvas();
    const view = createHangingCocoonsView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it.each(["firefly", "spiderlings", "larva"] as const)(
    "shows each cocoon with its guest, its scraps, and what comes out: %s",
    (guest) => {
      const view = createHangingCocoonsView();
      const state = game(guest);
      play(view, state, 0.1);
      const { length } = state.hangingCocoons;
      expect(seen(view.floor)).toBeGreaterThanOrEqual(4 * length);
      const calm = seen(view.over);
      const events: SimEvent[] = [];
      const cocoon = state.hangingCocoons.find(isClosed)!;
      hitCocoon(cocoon, 1, { x: 1, y: 0 }, events);
      play(view, state, 0.1, events);
      expect(seen(view.over)).toBeGreaterThan(calm);
      hitCocoon(cocoon, HANGING_COCOON.hitPoints, { x: 1, y: 0 }, events);
      play(view, state, 0.4, events);
      expect(cocoon.phase).toBe("open");
      expect(seen(view.over)).toBeGreaterThan(5);
      play(view, state, 4);
      view.reset();
      view.dispose();
    },
  );

  it("shows the sparks of a firefly, and they go out", () => {
    const view = createHangingCocoonsView();
    const state = createState(1);
    play(view, state, 0.1, [{ type: "firefly-burst", x: 0, y: 200 }]);
    expect(seen(view.over)).toBeGreaterThan(20);
    play(view, state, 1.5);
    expect(view.over.visible).toBe(false);
    view.dispose();
  });
});

describe("how a cocoon moves", () => {
  const cocoon = { id: 1, phase: "closed", ticks: 0, hitTicks: 9999, pushX: 0 } as const;

  it("kicks with spiderlings in it, with calm times between", () => {
    const kicks = Array.from({ length: 200 }, (_, index) => kickOf(index / 60, 1));
    expect(Math.max(...kicks)).toBeGreaterThan(0.5);
    expect(kicks.filter((kick) => kick === 0).length).toBeGreaterThan(60);
  });

  it("moves in another way for each guest, swells when it tears, and swings when it is empty", () => {
    const swings = (["firefly", "spiderlings", "larva"] as const).map(
      (guest) => poseOf({ ...cocoon, guest }, 1.2).swing,
    );
    expect(new Set(swings).size).toBe(3);
    const tearing = poseOf({ ...cocoon, guest: "larva", phase: "tearing", ticks: 24 }, 0);
    expect(tearing.swell).toBeGreaterThan(0.1);
    const open = poseOf({ ...cocoon, guest: "larva", phase: "open", ticks: 15 }, 0);
    expect(Math.abs(open.swing)).toBeGreaterThan(0.05);
  });
});
