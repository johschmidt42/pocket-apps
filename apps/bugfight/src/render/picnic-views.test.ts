import { Mesh, type Group, type MeshBasicMaterial, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POPCORN, type KernelStart } from "../content/popcorn.ts";
import type { Swat } from "../content/swatter.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { createPopcornView } from "./popcorn-view.ts";
import { createSwatterView } from "./swatter-view.ts";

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

type View = { floor: Group; over: Group; update: ReturnType<typeof createSwatterView>["update"] };

/** Runs the game and shows it in 30 pictures per second. */
function play(view: View, state: GameState, seconds: number) {
  for (let frame = 0; frame < seconds * 30; frame++) {
    const events: SimEvent[] = [];
    for (let tick = 0; tick < TICKS_PER_SECOND / 30; tick++) events.push(...step(state, NO_INPUT));
    view.update(state, 0.5, 1 / 30, events);
  }
}
/** The number of the meshes that show. */
function seen(object: Object3D): number {
  if (!object.visible) return 0;
  const own =
    object instanceof Mesh && (object.material as MeshBasicMaterial).opacity > 0.01 ? 1 : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the fly swatter", () => {
  const swat: Swat = {
    ...{ at: 0.1, tool: "red", move: "slam", aim: "flies" },
    ...{ follow: 0.4, lock: 0.5, turn: 0.4 },
  };

  it("shows the shadow first, then the mark, then the swatter, and nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createSwatterView();
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    const state = createState(1, { swatter: { swats: [swat], flies: [] } });
    play(view, state, 0.3);
    const food = seen(view.floor);
    expect(seen(view.over)).toBeGreaterThan(0);
    const shadow = seen(view.over);
    play(view, state, 0.4);
    // The rim and the light of the round hole.
    expect(seen(view.floor)).toBe(food + 2);
    play(view, state, 0.45);
    expect(seen(view.over)).toBeGreaterThan(shadow);
    play(view, state, 1.2);
    expect(seen(view.over)).toBe(0);
    view.reset();
    view.dispose();
  });

  it("shows flat flies, the newspaper, the lane of a sweep, and a fly on the broken swatter", () => {
    const view = createSwatterView();
    const state = createState(1, {
      swatter: {
        swats: [
          { ...swat, tool: "paper" },
          { ...swat, at: 0.2, tool: "green", move: "sweep", turn: Math.PI / 2 },
          { ...swat, at: 3, move: "last" },
        ],
        flies: [],
      },
    });
    play(view, state, 0.8);
    const marked = seen(view.floor);
    const fly = { type: "fly-squashed", x: 0, y: 0 } as const;
    view.update(state, 1, 0.01, [
      { ...fly, id: 1, count: 1 },
      { ...fly, id: 2, count: 2 },
    ]);
    expect(seen(view.floor)).toBe(marked + 2);
    play(view, state, 3.4);
    const before = seen(view.over);
    play(view, state, 1.2);
    // The handle is gone, and the fly is there.
    expect(seen(view.over)).toBeGreaterThanOrEqual(before);
    // A new game has no flat flies.
    view.reset();
    view.update(createState(2, { swatter: { swats: [], flies: [] } }), 1, 0.01, []);
    expect(seen(view.over)).toBe(0);
    view.dispose();
  });
});

describe("the picture of the popcorn", () => {
  const kernel: KernelStart = { at: 0.1, size: "small", to: 1, beside: 0, fly: 2 };

  it("shows the muffins, the ring of a falling kernel, the bursts and the numbers", () => {
    const paint = fakeCanvas();
    const view = createPopcornView();
    view.update(createState(1), 1, 0.1, []);
    expect(paint).not.toHaveBeenCalled();
    const state = createState(1, {
      popcorn: { kernels: [kernel, { ...kernel, beside: 20 }], rattles: [0] },
    });
    state.player.x = 760;
    play(view, state, 1);
    const calm = seen(view.floor);
    play(view, state, 0.5);
    expect(seen(view.floor)).toBe(calm + 1);
    expect(seen(view.over)).toBe(0);
    // Both pop: a chain of two.
    const [first] = state.enemies;
    if (first === undefined) throw new Error("No kernel.");
    const { x, y } = first;
    state.seeds.push({
      ...{ x, y, prevX: x, prevY: y - 5, speedX: 0, speedY: 1700 },
      ...{ radius: 7, damage: 12, kind: "stone", pierce: 0, hit: [], finale: false },
    });
    play(view, state, 0.25);
    expect(seen(view.over)).toBeGreaterThanOrEqual(2);
    view.reset();
    view.dispose();
  });

  it("shows a burnt muffin with smoke, and a saved one", () => {
    const view = createPopcornView();
    const state = createState(1, { popcorn: { kernels: [kernel], rattles: [] } });
    state.player.x = 760;
    play(view, state, 2);
    const maps = () =>
      new Set(
        view.floor.children.flatMap((child) =>
          child instanceof Mesh && POPCORN.muffins.some(({ x }) => x === child.position.x)
            ? [(child.material as MeshBasicMaterial).map]
            : [],
        ),
      ).size;
    const fresh = maps();
    play(view, state, 1);
    expect(maps()).toBe(fresh + 1);
    play(view, state, 3);
    // The fresh ones are saved ones now.
    expect(maps()).toBe(fresh + 1);
    view.dispose();
  });
});

describe("the numbers of a chain", () => {
  it("count up at one place, and go away", () => {
    const numbers = createChainNumbers();
    numbers.show(1, 2, 0, 0);
    numbers.show(1, 3, 10, 0);
    numbers.show(2, 2, 900, 440);
    numbers.update(0.1);
    expect(seen(numbers.object)).toBe(2);
    numbers.update(2);
    expect(seen(numbers.object)).toBe(0);
    numbers.show(3, 99, 0, 0);
    expect(numbers.object.children).toHaveLength(2);
    numbers.reset();
    expect(seen(numbers.object)).toBe(0);
    numbers.dispose();
  });

  it("paint a long chain without end, and keep only the last pictures", () => {
    const numbers = createChainNumbers();
    for (let count = 2; count < 120; count++) numbers.show(1, count, 0, 0);
    numbers.show(1, 118, 0, 0);
    numbers.update(0.1);
    expect(seen(numbers.object)).toBe(1);
    numbers.dispose();
  });
});
