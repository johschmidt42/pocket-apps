import { Mesh, type Group, type MeshBasicMaterial, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import type { FrogVisit } from "../content/frog.ts";
import type { StormStrike } from "../content/storm.ts";
import { createBot } from "../sim/bot.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT, type Input } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createFrogView } from "./frog-view.ts";
import { createStormView } from "./storm-view.ts";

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

type View = { floor: Group; over: Group; update: ReturnType<typeof createFrogView>["update"] };

/** Runs the game and shows it in 15 pictures per second. */
function play(
  view: View,
  state: GameState,
  seconds: number,
  input: (state: GameState) => Input = () => NO_INPUT,
) {
  for (let frame = 0; frame < seconds * 15; frame++) {
    const events: SimEvent[] = [];
    for (let tick = 0; tick < TICKS_PER_SECOND / 15; tick++)
      events.push(...step(state, input(state)));
    view.update(state, 0.5, 1 / 15, events);
  }
}
const right = (perSecond: number) => () => ({ ...NO_INPUT, moveX: perSecond / TICKS_PER_SECOND });
const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
function cornersOf({ geometry, material }: Mesh): number {
  if ((material as MeshBasicMaterial).opacity <= 0.01) return 0;
  const all = geometry.index?.count ?? geometry.getAttribute("position").count;
  return Math.min(geometry.drawRange.count, all);
}
/** The number of the corners that show: the batches and the lines have one mesh for many things. */
function seen(object: Object3D): number {
  if (!object.visible) return 0;
  const own = isMesh(object) ? cornersOf(object) : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the pond frog", () => {
  const visit: FrogVisit = { seat: "top", come: 0, looks: [{ at: 2, seconds: 2 }] };
  const frogGame = (visits: FrogVisit[]) =>
    createState(1, { frog: { visits, swarms: [], nuts: [], baits: [] } });

  it("shows the frog, its gaze and the ring around Seven, and nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createFrogView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    const state = frogGame([visit]);
    play(view, state, 0.1);
    const empty = seen(view.over);
    play(view, state, 1.5);
    const closed = seen(view.floor);
    expect(closed).toBeGreaterThan(0);
    play(view, state, 0.8);
    // The gaze on the water, and the ring around Seven.
    expect(seen(view.floor)).toBeGreaterThan(closed);
    expect(seen(view.over)).toBeGreaterThan(empty);
    view.reset();
    view.dispose();
  });

  it("shows the mark, the tongue with its catch, the number and the stars", () => {
    const view = createFrogView();
    const state = frogGame([visit, { ...visit, seat: "left", looks: [{ at: 2.6, seconds: 1 }] }]);
    play(view, state, 2.4);
    const before = seen(view.floor);
    play(view, state, 0.3, right(700));
    expect(seen(view.floor)).not.toBe(before);
    const over = seen(view.over);
    const [frog] = state.attacks.midge.frogs;
    if (frog?.tongue) {
      frog.tongue.caught.push({ x: 0, y: 1 }, { x: 1, y: 0 });
      frog.tongue.nut = true;
    }
    play(view, state, 0.6, right(500));
    expect(seen(view.over)).toBeGreaterThan(over);
    const at = { x: 0, y: 200 };
    const caught = { type: "midge-caught", id: 5, ...at, lured: true } as const;
    view.update(state, 1, 0.01, [
      { ...caught, count: 1 },
      { ...caught, count: 2 },
      { type: "frog-croak", ...at },
      { type: "frog-gulp", ...at, count: 2 },
    ]);
    if (frog) frog.dazedTicks = 60;
    play(view, state, 0.3);
    expect(seen(view.over)).toBeGreaterThan(0);
    play(view, state, 2);
    view.dispose();
  });

  it("shows the real level, with two frogs", () => {
    const view = createFrogView();
    const state = createState(1, waveOfHazard("frog"));
    const bot = createBot();
    Object.assign(state.player, { level: 5 });
    play(view, state, 30, bot);
    expect(seen(view.floor)).toBeGreaterThan(0);
    view.reset();
    view.dispose();
  });
});

describe("the picture of the thunderstorm", () => {
  const places = [-400, -200, 0, 200, 400].map((x) => ({ x, y: 100 }));
  const strike: StormStrike = {
    ...{ at: 1.5, step: 0.1, charge: 0.6, hold: 0.2 },
    way: { kind: "chain", from: "left", links: 4 },
  };
  const stormGame = (strikes: StormStrike[]) =>
    createState(1, {
      storm: {
        plants: [{ at: 0, until: 90, places }],
        strikes,
        clegs: [{ at: 1.2, side: -1, y: 100, count: 5, way: "line" }],
        gusts: [{ at: 0.2, side: 1, drops: 3 }],
      },
    });
  /** The soft light over the whole picture. */
  const lightOf = (view: View) => {
    const light = view.over.children.at(-1);
    return light instanceof Mesh ? (light.material as MeshBasicMaterial).opacity : 0;
  };

  it("shows the pink bands first, then the lightning with a soft light", () => {
    const paint = fakeCanvas();
    const view = createStormView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.over.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    const state = stormGame([strike]);
    play(view, state, 1.4);
    const water = seen(view.floor);
    play(view, state, 0.8);
    expect(seen(view.floor)).toBeGreaterThan(water);
    expect(lightOf(view)).toBe(0);
    let most = 0;
    for (let part = 0; part < 12; part++) {
      play(view, state, 0.1);
      most = Math.max(most, lightOf(view));
    }
    // Never a white flash: photosensitive players.
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(0.05);
    view.reset();
    view.dispose();
  });

  it("shows the fluff of a broken cattail, a zapped cleg with its number, and the finale", () => {
    const view = createStormView();
    const state = stormGame([{ ...strike, way: { kind: "tree" }, hold: 0.6 }]);
    play(view, state, 1);
    const before = seen(view.over);
    const at = { x: 0, y: 100 };
    view.update(state, 1, 0.01, [
      { type: "enemy-died", id: 1, kind: "cattail", ...at },
      { type: "cleg-zapped", id: 2, ...at, count: 1, strike: 1 },
      { type: "cleg-zapped", id: 3, ...at, count: 2, strike: 1 },
    ]);
    expect(seen(view.over)).toBeGreaterThan(before);
    play(view, state, 4);
    expect(state.over).toBeNull();
    view.dispose();
  });
});
