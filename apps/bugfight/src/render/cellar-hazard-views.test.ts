import { Mesh, type Group, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CANDLES, type CandleGroup } from "../content/candles.ts";
import { floorOf, type TrapPicture } from "../content/mousetraps.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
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
  const own = isMesh(object) && "count" in object ? Number(object.count) : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the mousetraps", () => {
  const pictureOf = (rows: string[], more: Partial<TrapPicture> = {}): TrapPicture => ({
    ...floorOf(...rows),
    ...{ hold: 30, during: [], after: [], rest: 0.4, ...more },
  });
  const trapGame = (...pictures: TrapPicture[]) => createState(1, { mousetraps: { pictures } });

  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createMousetrapsView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(view.over.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    view.dispose();
  });

  it("shows the traps and the jars as they fall, lie, snap and leave", () => {
    const view = createMousetrapsView();
    const state = trapGame(pictureOf(["l6 .. r6 jj .. .. .. .. g8"]), pictureOf(["s6"]));
    play(view, state, 0.8);
    // An empty batch has one sprite without a size.
    expect(seen(view.floor)).toBe(1);
    play(view, state, 0.5);
    // The shadows of the traps in the air.
    expect(seen(view.floor)).toBeGreaterThan(1);
    play(view, state, 1.5);
    const lying = seen(view.floor);
    expect(lying).toBeGreaterThanOrEqual(8);
    const { x, y } = state.attacks.cricket.traps[0] ?? { x: 0, y: 0 };
    state.seeds.push({
      ...{ x, y: y - 60, prevX: x, prevY: y - 60, speedX: 0, speedY: 900, radius: 7 },
      ...{ damage: 30, kind: "stone", pierce: 0, hit: [], finale: false },
    });
    play(view, state, 0.4);
    // The bait with the pictures behind it, and the trap that jumps.
    expect(seen(view.over)).toBeGreaterThan(3);
    play(view, state, 4);
    view.reset();
    view.dispose();
  });

  it("shows the mark where an awake trap lands, the nuts, and the number of the chain", () => {
    const view = createMousetrapsView();
    const state = trapGame(pictureOf(["t2 .. s8"], { hold: 1.4 }));
    play(view, state, 2.6);
    const rattling = seen(view.floor);
    expect(rattling).toBeGreaterThan(0);
    play(view, state, 1.2);
    expect(state.attacks.cricket.traps.some(({ phase }) => phase === "hopping")).toBe(true);
    const before = seen(view.over);
    const thrown = { id: 1, length: 1, picture: 0, traps: 1, shot: true };
    state.drops.push({
      ...{ x: 300, y: 300, prevX: 300, prevY: 300, speedX: 10, speedY: 0, radius: 15 },
      ...{ look: "nut", thrown },
    });
    view.update(state, 1, 0.01, [{ type: "trap-chain", x: 0, y: 0, chain: 1, number: 4 }]);
    expect(seen(view.over)).toBeGreaterThan(before);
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
