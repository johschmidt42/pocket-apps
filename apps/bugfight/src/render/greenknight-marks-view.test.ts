import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh, MeshBasicMaterial } from "three";
import { GREEN_KNIGHT as BOSS } from "../content/greenknight.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { greenKnightOf } from "../sim/greenknight-body.ts";
import { callSquires } from "../sim/greenknight-court.ts";
import { singFence, throwRing } from "../sim/greenknight-weapons.ts";
import { createState } from "../sim/state.ts";
import type { GreenKnight } from "../sim/state.ts";
import { createGreenKnightMarksView } from "./greenknight-marks-view.ts";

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
function show(changes: Partial<GreenKnight>) {
  const state = createState(1, BOSS_WAVES.greenknight);
  const boss = greenKnightOf(state)!;
  const set = (more: Partial<GreenKnight>) => {
    Object.assign(boss, more);
    boss.prevX = boss.x;
    boss.prevY = boss.y;
  };
  set({ state: "guarding", x: 0, y: 205, air: 0, stateTicks: 30, ...changes });
  const view = createGreenKnightMarksView();
  const draw = (seconds = 0.1) => {
    view.update(state, [], seconds, 1);
  };
  draw();
  const all = view.object.children as Mesh[];
  const cracks = all.slice(0, BOSS.crack.most);
  const [floor, shots] = all.slice(BOSS.crack.most) as Mesh<InstancedBufferGeometry>[];
  /** The number of the marks on the disc now. */
  const marks = () => floor!.geometry.instanceCount;
  return { state, boss, view, set, draw, cracks, marks, shots: shots! };
}

const lane = { x: 0, y: 205, aimX: 0, aimY: -1 };

describe("the marks of the Green Knight", () => {
  it("show only in his fight, and paint nothing in other games", () => {
    const view = createGreenKnightMarksView();
    view.update(createState(1, FIRST_WAVE), [], 0.1, 1);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("his shadow is there from the moment when he comes down", () => {
    const { marks, set, draw } = show({ state: "waiting", air: 1 });
    expect(marks()).toBe(0);
    set({ state: "entering" });
    draw();
    expect(marks()).toBe(0);
    set({ air: 0.6 });
    draw();
    // His body, his sword, his lances and his hind legs.
    expect(marks()).toBe(6);
    set({ state: "guarding", air: 0 });
    draw();
    expect(marks()).toBe(1);
    set({ x: 2000 });
    draw();
    expect(marks()).toBe(0);
  });

  it("shows the lane of a ride and of the throw of his shield, but not while he rides", () => {
    const { marks, set, draw } = show({ state: "leveling", lane });
    expect(marks()).toBe(2);
    set({ stateTicks: 90 });
    draw();
    expect(marks()).toBe(2);
    set({ state: "aiming", stateTicks: 80 });
    draw();
    expect(marks()).toBe(2);
    set({ state: "riding" });
    draw();
    expect(marks()).toBe(1);
  });

  it("shows the arc of his sword in its warning and in the swing", () => {
    const { marks, set, draw } = show({ state: "winding" });
    expect(marks()).toBe(2);
    set({ state: "swinging", stateTicks: 5 });
    draw();
    expect(marks()).toBe(2);
    set({ state: "stuck" });
    draw();
    expect(marks()).toBe(1);
  });

  it("shows the place of his landing while his shadow hunts, and after it stopped", () => {
    const { marks, set, draw } = show({ state: "soaring", air: 1, stateTicks: 60 });
    expect(marks()).toBe(7);
    set({ stateTicks: 230 });
    draw();
    expect(marks()).toBe(7);
  });

  it("shows the cracks in the disc, and they fade out", () => {
    const { set, draw, cracks } = show({});
    expect(cracks.every(({ visible }) => !visible)).toBe(true);
    set({ cracks: [{ x: 100, y: -50, ticks: 1000 }] });
    draw();
    expect(cracks.map(({ visible }) => visible)).toEqual([true, false, false]);
    expect(cracks[0]!.position.x).toBe(100);
    const material = cracks[0]!.material as MeshBasicMaterial;
    expect(material.opacity).toBe(1);
    set({ cracks: [{ x: 100, y: -50, ticks: 60 }] });
    draw();
    expect(material.opacity).toBeLessThan(0.5);
  });

  it("a plate that broke off flies away, lies on the disc for a while, and is gone", () => {
    const { state, view, draw } = show({});
    const before = view.object.children.length;
    for (const plate of ["helm", "left"] as const)
      view.update(state, [{ type: "greenknight-plate", x: 0, y: 200, plate, angle: 0 }], 0.1, 1);
    expect(view.object.children).toHaveLength(before + 2);
    const plate = view.object.children.at(-1)!;
    draw(1);
    const { x } = plate.position;
    expect(x).not.toBe(0);
    draw(5);
    expect(plate.position.x).toBe(x);
    draw(20);
    expect(view.object.children).toHaveLength(before);
  });

  it("draws his seeds, his fences and the shadows of his squires", () => {
    const { state, boss, view, draw, shots, marks } = show({});
    throwRing(state, boss);
    singFence(state, boss, []);
    callSquires(state, []);
    state.drops.push({ ...state.drops[0]!, look: "sap" });
    draw();
    expect(shots.geometry.instanceCount).toBe(state.drops.length - 1);
    expect(marks()).toBe(1 + BOSS.squires.count);
    // His shots stay after his death.
    state.enemies = [];
    draw();
    expect(view.object.visible).toBe(true);
    view.update(state, [{ type: "greenknight-plate", x: 0, y: 0, plate: "croup", angle: 1 }], 0, 1);
    state.drops = [];
    draw();
    expect(view.object.visible).toBe(true);
    view.reset();
    draw();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});
