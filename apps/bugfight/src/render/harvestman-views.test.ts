import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh, ShaderMaterial } from "three";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { breakLeg, livingLegs, startStep, startSweep } from "../sim/harvestman-legs.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState, type Harvestman } from "../sim/state.ts";
import { footBursts, harvestmanEffects, isHarvestmanEvent } from "./harvestman-effects.ts";
import { createHarvestmanLegsView } from "./harvestman-legs-view.ts";
import { createHarvestmanMarksView } from "./harvestman-marks-view.ts";
import type { Particles } from "./particles.ts";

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

/** A fight with the boss at its place. Its feet stand at the sides. */
function fight(changes: Partial<Harvestman> = {}) {
  const state = createState(1, BOSS_WAVES.harvestman);
  const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman")!;
  Object.assign(boss, { y: 205, prevY: 205, height: 340, state: "stamping" }, changes);
  return { state, boss };
}
const died = (id: number, kind: "harvestman" | "harvestmanfoot"): SimEvent => ({
  type: "enemy-died",
  id,
  kind,
  x: 0,
  y: 0,
});

describe("the view of the legs of the harvestman", () => {
  /** The points and the colors of the legs: `[0]` is the first point. */
  const shapeOf = (view: ReturnType<typeof createHarvestmanLegsView>) => {
    const legs = view.object.children[3] as Mesh;
    const { position, color } = legs.geometry.attributes;
    return { position: position!, color: color! };
  };

  it("makes nothing in other games", () => {
    const view = createHarvestmanLegsView();
    view.update(createState(1, FIRST_WAVE), 1, 0.016, []);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("draws green stems in its entrance, then brown legs", () => {
    const { state, boss } = fight({ state: "entering", height: 1500, y: 825 });
    const view = createHarvestmanLegsView();
    view.update(state, 1, 0.016, []);
    expect(view.object.visible).toBe(true);
    const { color } = shapeOf(view);
    expect(color.getY(0)).toBeGreaterThan(color.getX(0));
    boss.state = "noticing";
    boss.stateTicks = 130;
    view.update(state, 1, 0.016, []);
    expect(color.getX(0)).toBeGreaterThan(color.getY(0));
    view.dispose();
  });

  it("flashes on the foot that a shot hits", () => {
    const { state } = fight();
    const view = createHarvestmanLegsView();
    view.update(state, 1, 0.016, []);
    const { color } = shapeOf(view);
    // The last piece of the first leg is the tip of its foot.
    const tip = 16 * 16;
    const before = color.getY(tip);
    const foot = state.enemies.find((enemy) => enemy.kind === "harvestmanfoot")!;
    const hit: SimEvent = { type: "enemy-hit", id: foot.id, kind: foot.kind };
    view.update(state, 1, 0.016, [hit]);
    expect(color.getY(tip)).toBeGreaterThan(before);
    view.update(state, 1, 1, []);
    view.update(state, 1, 1, []);
    expect(color.getY(tip)).toBeCloseTo(before);
  });

  it("hides a leg that is gone", () => {
    const { state, boss } = fight();
    const view = createHarvestmanLegsView();
    view.update(state, 1, 0.016, []);
    breakLeg(boss, []);
    const index = boss.legs.findIndex(({ lost }) => lost !== null);
    boss.legs[index]!.lost!.ticks = 99_999;
    view.update(state, 1, 0.016, []);
    const { position } = shapeOf(view);
    const point = index * 17 * 16;
    expect([position.getX(point), position.getY(point)]).toEqual([0, 0]);
  });

  it("after its death, its legs give way, and they go with the burst of its body", () => {
    const { state, boss } = fight();
    const view = createHarvestmanLegsView();
    view.update(state, 1, 0.016, []);
    const { position } = shapeOf(view);
    const knee = 2 * 16;
    const high = position.getZ(knee);
    state.enemies = [];
    view.update(state, 1, 0.016, [died(boss.id, "harvestman")]);
    expect(view.object.visible).toBe(true);
    view.update(state, 1, 1, []);
    expect(position.getZ(knee)).toBeLessThan(high - 100);
    view.update(state, 1, 1, []);
    expect(view.object.visible).toBe(false);
    view.reset();
    view.update(state, 1, 1, []);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });
});

describe("the marks of the harvestman", () => {
  /** The marks that show, with the values of their shaders. */
  const shown = (view: ReturnType<typeof createHarvestmanMarksView>) =>
    (view.object.children as Mesh<never, ShaderMaterial>[])
      .filter(({ visible }) => visible)
      .map(({ position, material }) => ({
        x: position.x,
        y: position.y,
        has: (name: string) => name in material.uniforms,
        value: (name: string) => material.uniforms[name]?.value as number,
      }));

  it("make nothing in other games, and show nothing in its entrance", () => {
    const view = createHarvestmanMarksView();
    view.update(createState(1, FIRST_WAVE));
    expect(view.object.children).toHaveLength(0);
    const { state } = fight({ state: "entering" });
    view.update(state);
    view.update(state);
    expect(shown(view)).toHaveLength(0);
    view.dispose();
  });

  it("show a ring at each standing foot, and dust where a foot came down", () => {
    const { state, boss } = fight();
    const view = createHarvestmanMarksView();
    view.update(state);
    view.update(state);
    expect(shown(view)).toHaveLength(8);
    Object.assign(boss.legs[0]!, { landedTicks: 12, reach: 78 });
    view.update(state);
    const dust = shown(view).find((mark) => mark.value("dust") > 0)!;
    expect(dust).toMatchObject({ x: boss.legs[0]!.x, y: boss.legs[0]!.y });
  });

  it("show where a foot and the body come down, and whether the mark still follows Seven", () => {
    const { state, boss } = fight({ state: "hunting" });
    const view = createHarvestmanMarksView();
    view.update(state);
    const options = { warnSeconds: 1, followSeconds: 0.7, reach: 78 };
    startStep(boss.legs[0]!, { x: 40, y: -200 }, options);
    boss.legs[0]!.step!.ticks = 60;
    view.update(state);
    const [body, foot] = shown(view);
    expect(body).toMatchObject({ x: boss.x, y: boss.y });
    expect(foot).toMatchObject({ x: 40, y: -200 });
    expect([foot!.value("part"), foot!.value("still")]).toEqual([0.5, 0]);
    boss.legs[0]!.step!.ticks = 100;
    view.update(state);
    expect(shown(view)[1]!.value("still")).toBe(1);
  });

  it("show the band of a sweep, and the next place of a lost leg before its jerk", () => {
    const { state, boss } = fight();
    const view = createHarvestmanMarksView();
    view.update(state);
    startSweep(state, boss, 1);
    breakLeg(boss, []);
    boss.legs.find(({ lost }) => lost !== null)!.lost!.ticks = 120;
    view.update(state);
    const marks = shown(view);
    expect(marks.filter((mark) => mark.has("swept"))).toHaveLength(1);
    expect(marks.filter((mark) => mark.has("halfLength"))).toHaveLength(1);
    expect(marks).toHaveLength(2 + livingLegs(boss).length - 1);
    view.dispose();
  });
});

describe("the effects of the harvestman", () => {
  it("start at the place of the event. The drop of its body shakes the most", () => {
    expect(isHarvestmanEvent({ type: "harvestman-step", x: 0, y: 0 })).toBe(true);
    expect(isHarvestmanEvent({ type: "wave-cleared" })).toBe(false);
    const burst = vi.fn();
    const particles = { burst } as never as Particles;
    const hard = harvestmanEffects({ type: "harvestman-plunge", x: 12, y: 34 }, particles);
    expect(burst).toHaveBeenCalledWith(12, 34, expect.objectContaining({ look: "puff" }));
    const soft = harvestmanEffects({ type: "harvestman-step", x: 0, y: 0 }, particles);
    expect(soft).toBeLessThan(hard);
  });

  it("at its death, its feet burst one after the other, after its body", () => {
    const events = [died(1, "harvestman"), died(2, "harvestmanfoot"), died(3, "harvestmanfoot")];
    const bursts = footBursts(events);
    expect(bursts.get(2)).toBeGreaterThanOrEqual(1.8);
    expect(bursts.get(3)!).toBeGreaterThan(bursts.get(2)!);
    expect(footBursts([died(3, "harvestmanfoot")]).size).toBe(0);
  });
});
