import { Mesh, type Group, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CANDLES, type CandleGroup } from "../content/candles.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import {
  laidTraps,
  pawStart,
  shootTrap,
  stillStretch,
  trapAt,
  trapGame,
} from "../sim/trap-testing.ts";
import { addTrap } from "../sim/traps.ts";
import { createCandlesView } from "./candles-view.ts";
import { createMousetrapsView } from "./mousetraps-view.ts";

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

type View = { floor: Group; over: Group; update: ReturnType<typeof createCandlesView>["update"] };

/** Runs the game and shows it in 15 pictures per second. */
function play(view: View, state: GameState, seconds: number) {
  for (let frame = 0; frame < seconds * 15; frame++) {
    const events: SimEvent[] = [];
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

describe("the picture of the mousetraps", () => {
  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createMousetrapsView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(view.over.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows the traps as they fall, lie, snap and fly off", () => {
    const view = createMousetrapsView();
    const state = trapGame([stillStretch(["l6 .. r6 .. t8 .. .. .. s8"])]);
    Object.assign(state.player, { x: -700, y: -380 });
    play(view, state, 0.2);
    // The shadows of the traps in the air.
    expect(seen(view.floor)).toBeGreaterThan(1);
    play(view, state, 1.5);
    const lying = seen(view.floor);
    expect(lying).toBeGreaterThanOrEqual(8);
    for (const trap of state.attacks.cricket.traps) shootTrap(state, trap);
    play(view, state, 0.4);
    // The baits with the pictures behind them, and the traps in the air.
    expect(seen(view.over)).toBeGreaterThan(10);
    play(view, state, 3);
    expect(seen(view.floor)).toBeLessThan(lying);
    view.reset();
    view.dispose();
  });

  it("shows the jars, the mark where an awake trap lands, and a cricket in a bar", () => {
    const view = createMousetrapsView();
    const state = laidTraps([".. .. S8 .. .. .. s8"]);
    view.update(state, 1, 0.1, []);
    const before = seen(view.floor);
    state.attacks.cricket.jars = [{ id: 900, x: 0, y: 200, prevX: 0, prevY: 210 }];
    view.update(state, 1, 0.1, []);
    expect(seen(view.floor)).toBeGreaterThan(before);
    play(view, state, 1);
    expect(state.attacks.cricket.traps[0]?.phase).toBe("hopping");
    Object.assign(trapAt(state, 1), { phase: "spent", caught: true });
    view.update(state, 1, 0.1, []);
    expect(seen(view.over)).toBeGreaterThan(0);
    view.dispose();
  });

  it("shows a trap that clicks, one that rests after its hop, and the giant one that breathes", () => {
    const view = createMousetrapsView();
    const state = laidTraps([".. .. s8 .. S8"]);
    addTrap(state, { kind: "giant", toward: 8, awake: false }, { x: 300, y: 130 }, null);
    Object.assign(trapAt(state), { phase: "clicking", ticks: 10 });
    Object.assign(trapAt(state, 1), { phase: "hopping", ticks: 55 });
    view.update(state, 1, 0.1, []);
    // One sprite for each of them, at least.
    expect(seen(view.floor) + seen(view.over)).toBeGreaterThanOrEqual(3);
    view.dispose();
  });

  it("shows the number of the chain, under the words in the middle of the field", () => {
    const view = createMousetrapsView();
    const state = laidTraps([".."]);
    view.update(state, 1, 0.01, []);
    const before = seen(view.over);
    const at = (x: number) => ({ type: "trap-chain", x, y: 420, number: 4 }) as const;
    view.update(state, 1, 0.01, [
      { type: "bait-breaks", x: 0, y: 0 },
      { ...at(0), chain: 1 },
      { ...at(700), chain: 2 },
    ]);
    expect(seen(view.over)).toBe(before + 2);
    const heights: number[] = [];
    view.over.getObjectByName("chainNumbers")?.traverse((one) => heights.push(one.position.y));
    const [middle = 0, side = 0] = heights.slice(1);
    expect(middle).toBeLessThan(side);
    view.dispose();
  });

  it("shows the paw with its shadow and its mark, and the giant trap that holds it", () => {
    const view = createMousetrapsView();
    const state = laidTraps([".."], { paws: [pawStart({ at: 1.4 })] });
    state.player.x = 0;
    play(view, state, 0.6);
    const shadow = seen(view.floor) + seen(view.over);
    play(view, state, 0.9);
    expect(state.attacks.cricket.paws[0]?.phase).toBe("lock");
    expect(seen(view.floor) + seen(view.over)).toBeGreaterThan(shadow);
    play(view, state, 0.4);
    expect(state.attacks.cricket.paws[0]?.phase).toBe("down");
    play(view, state, 0.3);
    const [paw] = state.attacks.cricket.paws;
    if (paw === undefined) throw new Error("No paw.");
    addTrap(state, { kind: "giant", toward: 8, awake: false }, paw, null);
    play(view, state, 0.1);
    Object.assign(paw, { phase: "caught", ticks: 0 });
    play(view, state, 1.6);
    expect(state.attacks.cricket.phase).toBe("end");
    view.reset();
    view.dispose();
  });
});

describe("the picture of the candles", () => {
  const EMPTY: CandleGroup = { moths: [], drafts: [], drops: [], chimes: [], gust: 90 };
  const candleGame = (group: Partial<CandleGroup> = {}) =>
    createState(1, { candles: { ...EMPTY, ...group }, lamps: CANDLES.lamps });

  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createCandlesView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows the flames, the smoke of a dead candle, and a star where a stone can light one", () => {
    const view = createCandlesView();
    const state = candleGame();
    play(view, state, 3);
    const flames = seen(view.over);
    expect(flames).toBe(6);
    const { candles } = state.attacks.hawkmoth;
    for (const candle of candles) candle.flame = 0;
    expect(seen(view.over)).toBe(6);
    view.update(state, 1, 0.1, [{ type: "candle-out", x: 0, y: 0 }]);
    // The flames are gone, the smoke is there.
    expect(seen(view.over)).toBe(1);
    const low = candles.toSorted((one, other) => one.y - other.y)[0];
    if (low !== undefined) low.flame = 1;
    for (const candle of candles) candle.x = 0;
    view.update(state, 1, 2, []);
    view.update(state, 1, 0.1, []);
    expect(seen(view.over)).toBeGreaterThan(3);
    view.reset();
    view.dispose();
  });

  it("shows the air of a draft from both sides, and it is calm behind Seven", () => {
    const view = createCandlesView();
    const state = candleGame({
      drafts: [
        { at: 2, side: -1, y: 100 },
        { at: 2, side: 1, y: -200 },
      ],
    });
    play(view, state, 1.9);
    const calm = seen(view.over);
    play(view, state, 0.6);
    expect(seen(view.over)).toBeGreaterThan(calm);
    play(view, state, 1.5);
    const open = seen(view.over);
    Object.assign(state.player, { x: -740, y: 100 });
    view.update(state, 1, 0, []);
    expect(seen(view.over)).toBeLessThan(open);
    view.dispose();
  });

  it("shows a drop with its shadow and its mark, and a burning stone", () => {
    const view = createCandlesView();
    const state = candleGame({ drops: [{ at: 3, to: "seven" }] });
    play(view, state, 2.9);
    const [low, high] = [seen(view.floor), seen(view.over)];
    play(view, state, 0.6);
    expect(seen(view.floor)).toBe(low + 2);
    expect(seen(view.over)).toBe(high + 1);
    for (const drop of state.attacks.hawkmoth.drops) drop.hitPoints = 10;
    state.seeds.push({
      ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: 900, radius: 7, burning: true },
      ...{ damage: 30, kind: "stone", pierce: 0, hit: [], finale: false },
    });
    view.update(state, 1, 0.1, []);
    expect(seen(view.over)).toBe(high + 2);
    view.dispose();
  });

  it("shows the eyes and the jaws of the dark when no candle burns", () => {
    const view = createCandlesView();
    const state = candleGame();
    play(view, state, 3);
    for (const candle of state.attacks.hawkmoth.candles) candle.flame = 0;
    const before = seen(view.floor);
    play(view, state, 1.2);
    expect(seen(view.floor)).toBeGreaterThanOrEqual(before);
    // The smoke is gone or not: the two jaws are there.
    expect(seen(view.over)).toBeGreaterThanOrEqual(2);
    view.dispose();
  });

  it("shows the great gust over the whole field, and high flames at the end", () => {
    const view = createCandlesView();
    const state = candleGame({ gust: 3 });
    play(view, state, 2.9);
    const calm = seen(view.over);
    play(view, state, 1.9);
    expect(seen(view.over)).toBeGreaterThan(calm + 20);
    play(view, state, 1.4);
    for (const candle of state.attacks.hawkmoth.candles) candle.flame = 1;
    play(view, state, 0.5);
    expect(state.attacks.hawkmoth.finale?.phase).toBe("blaze");
    expect(seen(view.over)).toBeGreaterThanOrEqual(6);
    view.dispose();
  });
});
