import { beforeEach, describe, expect, it, vi } from "vitest";
import { InstancedMesh, type Mesh } from "three";
import { DRILLMASTER as BOSS } from "../content/drillmaster.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { rollTrunks, throwCore, wakeGrubs } from "../sim/drillmaster-things.ts";
import { newSeam } from "../sim/drillmaster-wood.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { createState, type Drillmaster } from "../sim/state.ts";
import {
  paintDrillBack,
  paintDrillHelmet,
  paintDrillLogShade,
  paintDrillTube,
  paintDrillWing,
} from "./drillmaster-painter.ts";
import { createDrillMarksView } from "./drillmaster-marks-view.ts";

/** A fake 2D canvas that counts the painted shapes: jsdom has none. A gradient takes its stops. */
function fakeContext(painted: () => void): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {
    ...{ fill: painted, fillRect: painted, stroke: painted, drawImage: painted },
  };
  return new Proxy(fields, {
    get(target, name) {
      if (name in target) return target[name];
      return () => ({ addColorStop: vi.fn() });
    },
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  }) as never;
}

const painted = vi.fn();

beforeEach(() => {
  painted.mockClear();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeContext(painted));
});

/** The view of a fight with the Drillmaster in this state. */
function show(changes: Partial<Drillmaster> = {}) {
  const state = createState(1, BOSS_WAVES.drillmaster, { again: true });
  const boss = state.enemies.find((enemy): enemy is Drillmaster => enemy.kind === "drillmaster")!;
  Object.assign(boss, { state: "hovering", stateTicks: 30, x: 0, y: 215 }, changes);
  const view = createDrillMarksView();
  const update = (seconds = 0.1) => {
    view.update(state, 0, seconds);
  };
  update();
  const count = (name: string) => {
    const mesh = view.object.getObjectByName(name);
    return mesh instanceof InstancedMesh ? mesh.count : -1;
  };
  const isVisible = (name: string) => view.object.getObjectByName(name)!.visible;
  return { view, state, boss, update, count, isVisible };
}

const hole = (x: number, closing = 0) => ({ x, y: 220, ticks: 60, closing });

describe("the arena of the Drillmaster", () => {
  it("shows only in his fight, and stays after his death", () => {
    const other = createDrillMarksView();
    other.update(createState(1, FIRST_WAVE), 0, 0.1);
    expect(other.object.visible).toBe(false);
    other.dispose();
    const { view, state, update, count, isVisible } = show({ holes: [hole(0), hole(300)] });
    expect(isVisible("deck") && isVisible("shadow")).toBe(true);
    state.enemies = [];
    update();
    expect(isVisible("deck")).toBe(true);
    expect(isVisible("shadow")).toBe(false);
    expect(count("holes")).toBe(2);
    view.reset();
    expect(view.object.visible).toBe(false);
    update();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("comes with the ground, and its top log rolls away in phase 3", () => {
    const { view, state, boss, update, isVisible } = show();
    view.update(state, 500, 0.1);
    const deck = view.object.getObjectByName("deck") as Mesh;
    expect(deck.position.y).toBeGreaterThan(400);
    expect(isVisible("top")).toBe(true);
    boss.broken = true;
    for (let step = 0; step < 8; step++) update();
    expect(isVisible("top")).toBe(false);
  });

  it("lets the holes glow while stones can jam his drill, but not one with a grub", () => {
    const { state, boss, update, count, isVisible } = show({
      holes: [hole(0), hole(300), hole(-300, 40)],
    });
    expect(count("glows")).toBe(0);
    expect(count("resins")).toBe(1);
    Object.assign(boss, { state: "tunneling", tracks: [{ x: 0, y: 0, angle: 1, ticks: 30 }] });
    update();
    expect(count("glows")).toBe(2);
    expect(count("heats")).toBe(0);
    expect(count("cracks")).toBe(1);
    expect(count("puffs")).toBe(1);
    expect(isVisible("tip")).toBe(true);
    boss.jam = 100;
    wakeGrubs(state, [hole(300)], 1, []);
    update();
    expect(count("glows")).toBe(1);
    expect(count("heats")).toBe(1);
  });

  it("breaks the bark where he comes out, and cuts the lid of his entrance", () => {
    const { boss, update, isVisible } = show({ state: "bulging", attack: "hops" });
    expect(isVisible("star")).toBe(true);
    Object.assign(boss, { state: "jamming", attack: "bore" });
    update();
    expect(isVisible("star")).toBe(true);
    Object.assign(boss, { state: "entering", stateTicks: ticksOf(0.25) });
    update();
    expect(isVisible("lid") && isVisible("tip")).toBe(true);
    expect(isVisible("shadow")).toBe(false);
  });

  it("shows a seam with its dots and its burls, then the split", () => {
    const { state, boss, update, count } = show({ state: "seaming", stateTicks: 100 });
    const seam = newSeam(state, 1);
    boss.seams = [seam];
    update();
    expect(count("burls")).toBeGreaterThan(3);
    const dots = count("dots");
    expect(dots).toBeGreaterThan(20);
    expect(count("splits")).toBe(0);
    seam.cut = 5000;
    for (const knot of seam.knots) knot.ticks = 0;
    update();
    expect(count("dots")).toBe(0);
    expect(count("splits")).toBeGreaterThan(10);
  });

  it("shows the lanes of the logs, and a light in the gap of the trunks", () => {
    const { state, boss, update, count } = show({ state: "breaking", stateTicks: 200 });
    boss.gaps = [rollTrunks(state, 3, [])];
    throwCore(state, { x: 0, y: 200 }, []);
    for (const enemy of state.enemies)
      if (enemy.kind === "drilllog") enemy.stateTicks = ticksOf(0.6);
    update();
    expect(count("gaps")).toBe(1);
    expect(count("lanes")).toBe(8);
    expect(count("dots")).toBeGreaterThan(40);
    for (const enemy of state.enemies) if (enemy.kind === "drilllog") enemy.state = "rolling";
    for (let step = 0; step < 6; step++) {
      state.tick += 1;
      update();
    }
    expect(count("dots")).toBe(0);
    expect(count("puffs")).toBeGreaterThan(2);
  });

  it("shows the ring and the shadow of his dive", () => {
    const { boss, update, isVisible } = show({ state: "aiming", stateTicks: 10 });
    expect(isVisible("ring") && isVisible("shadow")).toBe(true);
    boss.stateTicks = ticksOf(BOSS.dive.aimSeconds - 0.1);
    update();
    boss.state = "diving";
    update();
    expect(isVisible("ring")).toBe(true);
  });
});

describe("the pictures of the Drillmaster", () => {
  it.each([
    ["his wings", () => paintDrillWing("fore", 1)],
    ["his wings on the left side", () => paintDrillWing("hind", -1)],
    ["his back", paintDrillBack],
    ["his tube", paintDrillTube],
    ["his helmet", paintDrillHelmet],
    ["the shade of a log", paintDrillLogShade],
  ])("paints %s", (_, paint) => {
    painted.mockClear();
    expect(paint().width).toBeGreaterThan(0);
    expect(painted.mock.calls.length).toBeGreaterThan(1);
  });
});
