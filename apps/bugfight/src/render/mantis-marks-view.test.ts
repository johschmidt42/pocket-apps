import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh } from "three";
import { MANTIS as BOSS } from "../content/mantis.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { mantisOf } from "../sim/mantis-lanes.ts";
import { createState } from "../sim/state.ts";
import type { Mantis } from "../sim/state.ts";
import { createMantisMarksView, paintStem } from "./mantis-marks-view.ts";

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
function show(changes: Partial<Mantis>) {
  const state = createState(1, BOSS_WAVES.mantis);
  const boss = mantisOf(state)!;
  Object.assign(boss, { state: "lurking", x: 0, y: 305, prevX: 0, prevY: 305 }, changes);
  const view = createMantisMarksView();
  view.update(state, [], 0.1, 1, 0);
  const all = view.object.children as Mesh[];
  const stems = all.slice(0, BOSS.perches.length);
  const [shade, armA, armB, tip, trace, shadow, landing] = all.slice(BOSS.perches.length);
  return {
    ...{ state, boss, view, stems },
    ...{
      shade: shade!,
      arms: [armA!, armB!],
      tip: tip!,
      trace: trace!,
      shadow: shadow!,
      landing: landing!,
    },
  };
}

describe("the marks of the praying mantis", () => {
  it("show only in her fight, and paint nothing in other games", () => {
    const view = createMantisMarksView();
    view.update(createState(1, FIRST_WAVE), [], 0.1, 1, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("her stems come with the ground in her entrance, and go with it after her death", () => {
    const { state, boss, view, stems } = show({ state: "entering", y: 905 });
    expect(stems.every((stem) => stem.visible)).toBe(true);
    expect(view.object.position.y).toBeCloseTo(600);
    boss.state = "lurking";
    view.update(state, [], 0.1, 1, 0);
    expect(view.object.position.y).toBe(0);
    state.enemies = [];
    view.update(state, [], 0.1, 1, 300);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.y).toBe(-300);
    view.update(state, [], 0.1, 1, 5000);
    expect(view.object.visible).toBe(false);
    view.reset();
    view.update(state, [], 0.1, 1, 0);
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("her lane shows while her arms are open, flashes when her aim is fixed, and her strike leaves a trace", () => {
    const lane = { x: 0, y: 183, aimX: 0, aimY: -1, length: 500 };
    const { state, boss, view, shade, arms, tip, trace } = show({ state: "cocking", lane });
    expect([shade.visible, ...arms.map((arm) => arm.visible), tip.visible]).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect(shade.position.y).toBeCloseTo(183 - 250);
    const before = arms[0]!.scale.y;
    view.update(state, [{ type: "mantis-lock", x: 0, y: 305 }], 0.02, 1, 0);
    expect(arms[0]!.scale.y).toBeGreaterThan(before);
    boss.state = "striking";
    view.update(state, [{ type: "mantis-strike", x: 0, y: 305, aimX: 0, aimY: -1 }], 0.02, 1, 0);
    expect(shade.visible).toBe(false);
    expect(trace.visible).toBe(true);
    view.update(state, [{ type: "mantis-cock", x: 0, y: 305 }], 1, 1, 0);
    expect(trace.visible).toBe(false);
  });

  it("her shadow in a leap, and the place where she lands", () => {
    const { state, boss, view, shadow, landing } = show({
      state: "leaping",
      air: 0.8,
      toX: 400,
      toY: 200,
    });
    expect(shadow.visible).toBe(true);
    expect(landing.visible).toBe(true);
    expect(landing.position.x).toBe(400);
    boss.state = "lurking";
    boss.air = 0;
    view.update(state, [], 0.1, 1, 0);
    expect(shadow.visible).toBe(false);
    expect(landing.visible).toBe(false);
  });

  it("paints a stem with its shadow, its stripes and two leaves", () => {
    const context = fakeContext();
    const fill = vi.fn();
    context.fill = fill;
    paintStem(context);
    expect(fill).toHaveBeenCalledTimes(4);
    expect(context.filter).toBe("none");
  });
});
