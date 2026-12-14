import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh } from "three";
import { IRON_WOODLOUSE as BOSS } from "../content/ironwoodlouse.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { createState, type IronWoodlouse } from "../sim/state.ts";
import { createIronMarksView } from "./iron-marks-view.ts";

/**
 * A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. The painter sets some fields
 * (`fillStyle`): the fake keeps them.
 */
function fakeContext(): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  return context as never;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext());
});

/** The view of a fight with the boss in this state. */
function show(changes: Partial<IronWoodlouse>) {
  const state = createState(1, BOSS_WAVES.ironwoodlouse);
  const boss = state.enemies.find(
    (enemy): enemy is IronWoodlouse => enemy.kind === "ironwoodlouse",
  )!;
  Object.assign(boss, { state: "walking", x: 0, y: 200, prevX: 0, prevY: 200 }, changes);
  const view = createIronMarksView();
  view.update(state, [], 0.1, 1);
  const all = view.object.children as Mesh[];
  const [heap, planks, hole] = all;
  const rest = all.slice(3);
  return {
    ...{ state, boss, view, heap: heap!, planks: planks!, hole: hole! },
    cracks: rest.slice(0, 7),
    ripples: rest.slice(7, 10),
    mists: rest.slice(10, 17),
    shadow: rest[17]!,
    landing: rest[18]!,
    ember: rest[19]!,
    flames: rest.slice(20),
  };
}

const visible = (things: readonly { visible: boolean }[]) =>
  things.filter((thing) => thing.visible).length;

describe("the marks of the Iron Woodlouse", () => {
  it("show only in its fight, and paint nothing in other games", () => {
    const view = createIronMarksView();
    view.update(createState(1, FIRST_WAVE), [], 0.1, 1);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("the heap of crates comes with the ground, and its planks stay for some seconds", () => {
    const { state, boss, view, heap, planks } = show({ state: "waiting" });
    expect(heap.visible).toBe(true);
    expect(planks.visible).toBe(false);
    boss.state = "noticing";
    view.update(state, [{ type: "iron-crates", x: 0, y: 200 }], 0.1, 1);
    expect(heap.visible).toBe(false);
    expect(planks.visible).toBe(true);
    view.update(state, [], 9, 1);
    expect(planks.visible).toBe(false);
  });

  it("the floor cracks where its weight lands, and the cracks fade", () => {
    const { state, view, cracks } = show({});
    expect(visible(cracks)).toBe(0);
    view.update(
      state,
      [
        { type: "iron-slam", x: 100, y: -50 },
        { type: "iron-bounce", x: -700, y: 80 },
      ],
      0.1,
      1,
    );
    expect(visible(cracks)).toBe(2);
    expect(cracks[0]!.position.x).toBe(100);
    expect(cracks[1]!.position.x).toBe(-700);
    expect(cracks[0]!.scale.x).toBeGreaterThan(cracks[1]!.scale.x);
    view.update(state, [], 8, 1);
    expect(visible(cracks)).toBe(0);
  });

  it("the well breaks open with mist and ripples, and it leaves with the ground after its death", () => {
    const { state, boss, view, hole, mists, ripples } = show({ phase: 4 });
    expect(hole.visible).toBe(false);
    view.update(state, [{ type: "iron-well", x: 0, y: 200 }], 0.05, 1);
    boss.well = true;
    const young = hole.scale.x;
    expect(visible(mists)).toBe(mists.length);
    expect(visible(ripples)).toBe(1);
    view.update(state, [], 0.5, 1);
    expect(hole.visible).toBe(true);
    expect(hole.scale.x).toBeGreaterThan(young);
    expect(hole.position.x).toBe(BOSS.well.x);
    // It drinks: the water waves faster.
    boss.state = "drinking";
    for (let frame = 0; frame < 10; frame++) view.update(state, [], 0.2, 1);
    expect(visible(ripples)).toBeGreaterThan(1);
    state.enemies = [];
    view.update(state, [], 0.1, 1);
    expect(view.object.visible).toBe(true);
    view.object.position.y = -1200;
    view.update(state, [], 0.1, 1);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("a new game has no well and no cracks", () => {
    const { state, boss, view, hole, cracks } = show({ well: true, phase: 4 });
    expect(hole.visible).toBe(true);
    view.update(state, [{ type: "iron-slam", x: 0, y: 0 }], 0.1, 1);
    boss.well = false;
    view.reset();
    view.update(state, [], 0.1, 1);
    expect(hole.visible).toBe(false);
    expect(visible(cracks)).toBe(0);
  });

  it("the shadow in a leap shows where it lands", () => {
    const leap = { state: "leaping", air: 0.8, toX: 300, toY: -100, stateTicks: 20 } as const;
    const { state, boss, view, shadow, landing } = show(leap);
    expect(shadow.visible).toBe(true);
    expect(landing.visible).toBe(true);
    expect([landing.position.x, landing.position.y]).toEqual([300, -100]);
    const size = landing.scale.x;
    boss.stateTicks = 50;
    view.update(state, [], 0.1, 1);
    expect(landing.scale.x).toBeGreaterThan(size);
    boss.heat = 1;
    view.update(state, [], 0.1, 1);
    boss.state = "walking";
    boss.air = 0;
    view.update(state, [], 0.1, 1);
    expect(visible([shadow, landing])).toBe(0);
  });

  it("its wheel glows, and each flame of its track burns until it is small", () => {
    const fresh = { x: 40, y: 50, ticks: 60 };
    const { state, boss, view, ember, flames } = show({ heat: 1, flames: [fresh] });
    expect(ember.visible).toBe(true);
    expect(visible(flames)).toBe(3);
    const size = flames[0]!.scale.x;
    fresh.ticks = 10;
    view.update(state, [], 0, 1);
    expect(flames[0]!.scale.x).toBeLessThan(size);
    boss.flames = [];
    boss.heat = 0;
    view.update(state, [], 0.1, 1);
    expect(visible([ember, ...flames])).toBe(0);
    view.dispose();
  });
});
