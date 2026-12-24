import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh, Object3D } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { THORN_KING as BOSS } from "../content/thornking.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState, type DropLook, type ThornKing } from "../sim/state.ts";
import { thornKingOf } from "../sim/thornking-body.ts";
import { createThornKingMarksView } from "./thornking-marks-view.ts";

/** A fake 2D canvas: jsdom has none. Each method does nothing; a gradient takes its stops. */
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
function show(changes: Partial<ThornKing>) {
  const state = createState(1, BOSS_WAVES.thornking);
  const boss = thornKingOf(state)!;
  const view = createThornKingMarksView();
  const draw = (events: SimEvent[] = [], seconds = 0.1) => {
    view.update(state, events, seconds, 1);
  };
  const set = (more: Partial<ThornKing>) => {
    Object.assign(boss, more);
    draw();
  };
  set({ state: "guarding", phase: 3, cover: 0, stateTicks: 30, ...changes });
  const [floor, things, rake] = view.object.children as [
    Mesh<InstancedBufferGeometry>,
    Mesh<InstancedBufferGeometry>,
    Object3D,
  ];
  return {
    ...{ state, boss, view, set, draw, rake },
    marks: () => floor.geometry.instanceCount,
    things: () => things.geometry.instanceCount,
  };
}

const lane = { x: 0, y: 200, aimX: 0, aimY: -1 };

describe("the marks of the Thorn King", () => {
  it("show only in his fight, and paint nothing in other games", () => {
    const view = createThornKingMarksView();
    view.update(createState(1, FIRST_WAVE), [], 0.1, 1);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("his shadow is under him, but not while he is under the leaves", () => {
    const { marks, set } = show({});
    expect(marks()).toBe(1);
    set({ state: "tumbling" });
    expect(marks()).toBe(1);
    set({ state: "hunting", dug: 1, cover: 1 });
    expect(marks()).toBe(0);
  });

  it("the lane of his ball shows before he rolls, not while he rolls", () => {
    const { marks, set } = show({ state: "curling", lane });
    expect(marks()).toBe(2);
    set({ stateTicks: 110 });
    expect(marks()).toBe(2);
    set({ state: "rolling", bounces: BOSS.phases[3].bounces });
    expect(marks()).toBe(1);
  });

  it("the teeth of the rake glow while they wait for a fast ball", () => {
    const { marks, set } = show({ state: "rolling", bounces: 1, lane });
    expect(marks()).toBe(2);
    set({ lane: { x: 0, y: BOSS.rake.y, aimX: 1, aimY: 0 } });
    expect(marks()).toBe(2);
    set({ state: "guarding", lane: null });
    expect(marks()).toBe(1);
  });

  it("a husk has a mark on the ground and a picture in the air, until it is down", () => {
    const husk = { fromX: 0, fromY: 200, toX: 100, toY: -200, ticks: 10, all: 100 };
    const { marks, things, set } = show({ husks: [husk, { ...husk, toX: -100 }] });
    expect(marks()).toBe(3);
    expect(things()).toBe(2);
    set({ husks: [{ ...husk, ticks: 100 }] });
    expect(marks()).toBe(1);
    expect(things()).toBe(0);
  });

  it("the ring around his nose, and the warning before he breaks out", () => {
    const { marks, set } = show({ state: "sniffing" });
    expect(marks()).toBe(2);
    set({ state: "breaching", dug: 1 });
    expect(marks()).toBe(1);
  });

  it("the handle of the rake swings up, and the rake flies to the other side", () => {
    const { rake, set, boss } = show({});
    const low = rake.position.z;
    const handle = rake.children[0]!;
    const long = handle.scale.x;
    expect(long).toBeGreaterThan(0);
    set({ rake: { ...boss.rake, state: "swinging", ticks: BOSS.rake.swingSeconds * 120 } });
    expect(handle.scale.x).toBeLessThan(0);
    expect(rake.position.z).toBeGreaterThan(low);
    set({ rake: { ...boss.rake, state: "flying", ticks: 20, side: -1 } });
    expect(rake.scale.x).toBeGreaterThan(1);
    set({ rake: { ...boss.rake, state: "flying", ticks: 80, side: -1 } });
    expect(rake.position.z).toBeGreaterThan(low);
  });

  it("draws his spines, his leaves and his apples, also after he is gone", () => {
    const { state, draw, things } = show({});
    const drop = (look: DropLook) => ({
      ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 10, speedY: -90, radius: 12, look },
    });
    state.drops = [drop("thornspine"), drop("thornleaf"), drop("thornapple"), drop("leaf")];
    draw();
    expect(things()).toBe(3);
    state.enemies = [];
    draw();
    expect(things()).toBe(3);
  });

  it("at his end he sleeps under a rain of leaves, until a new game starts", () => {
    const { state, view, draw, things } = show({});
    state.enemies = [];
    draw([{ type: "enemy-died", id: 1, kind: "thornking", x: 50, y: 60 }]);
    expect(things()).toBe(0);
    draw([], BOSS_DEATH.blastSeconds + 0.5);
    expect(things()).toBeGreaterThan(40);
    draw();
    const sleeper = view.object.children.at(-1)!;
    expect(sleeper.position.x).toBe(50);
    view.reset();
    draw();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});
