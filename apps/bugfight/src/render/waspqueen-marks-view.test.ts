import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh, ShaderMaterial } from "three";
import { COMB, WASP_GUARD, WASP_QUEEN } from "../content/waspqueen.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { QUEEN_CELL } from "../sim/comb-cells.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { createState, type BurstingCell, type WaspQueen } from "../sim/state.ts";
import { callGuard, livingGuards } from "../sim/wasp-guard.ts";
import { cellLooks } from "./comb-cells-mesh.ts";
import { createWaspQueenMarksView } from "./waspqueen-marks-view.ts";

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

const cell = (changes: Partial<BurstingCell> = {}): BurstingCell => ({
  ...QUEEN_CELL,
  ticks: 60,
  burstAt: 120,
  broken: false,
  ...changes,
});

/** The view of a fight with the queen in this state. */
function show(changes: Partial<WaspQueen>) {
  const state = createState(1, BOSS_WAVES.waspqueen);
  const boss = state.enemies.find((enemy): enemy is WaspQueen => enemy.kind === "waspqueen")!;
  Object.assign(boss, { x: 0, y: 230, state: "hovering" }, changes);
  const view = createWaspQueenMarksView();
  const draw = (arrival = 0, left: number | null = 0) => {
    view.update(state, arrival, left);
  };
  draw();
  // The first picture draws each mark far away: the graphics card gets its shaders before the fight.
  const warm = view.object.children.every((mesh) => mesh.visible);
  draw();
  const [cells, lane, ...rest] = view.object.children as Mesh<never, ShaderMaterial>[];
  const thrusts = rest.slice(0, WASP_GUARD.count);
  const [parry, open, cap, cut, day, scraps] = rest.slice(WASP_GUARD.count);
  return {
    ...{ warm, state, boss, view, draw, cells: cells!, lane: lane!, thrusts, parry: parry! },
    ...{ open: open!, cap: cap!, cut: cut!, day: day!, scraps: scraps! },
  };
}

const countOf = (mesh: Mesh) => (mesh.geometry as InstancedBufferGeometry).instanceCount;

describe("the marks of the wasp queen", () => {
  it("show only in her fight, and paint nothing in other games", () => {
    const view = createWaspQueenMarksView();
    view.update(createState(1, FIRST_WAVE), 0, null);
    expect(view.object.visible).toBe(false);
    view.update(createState(1, BOSS_WAVES.waspqueen), 0, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("the cap of her cell comes with the ground, the cut runs round it, and the cap flies off", () => {
    const { boss, draw, cap, cut, open, view } = show({ state: "entering" });
    draw(300);
    expect(cap.visible).toBe(true);
    expect(cut.visible).toBe(false);
    expect(cap.position.y).toBe(COMB.originY + 300);
    Object.assign(boss, { state: "noticing", stateTicks: 60 });
    draw();
    expect(cut.visible).toBe(true);
    expect(cut.material.uniforms.part!.value).toBeGreaterThan(0.1);
    Object.assign(boss, { state: "rising", stateTicks: 40 });
    draw();
    expect(cap.visible).toBe(true);
    expect(cap.position.x).toBeGreaterThan(50);
    expect(open.visible).toBe(true);
    boss.stateTicks = TICKS_PER_SECOND;
    draw();
    expect(cap.visible).toBe(false);
    view.dispose();
  });

  it("the lane of a lunge, and the thread of a feint", () => {
    const { boss, draw, lane } = show({ state: "aiming", fromX: 0, fromY: 230, toX: 0, toY: -300 });
    expect(lane.visible).toBe(true);
    expect(lane.material.uniforms.feint!.value).toBe(0);
    Object.assign(boss, { phase: 3, fired: 2 });
    draw();
    expect(lane.material.uniforms.feint!.value).toBe(1);
    Object.assign(boss, { state: "lunging", fired: 0 });
    draw();
    expect(lane.material.uniforms.locked!.value).toBe(1);
    boss.state = "recovering";
    draw();
    expect(lane.visible).toBe(false);
  });

  it("the parry shows in front of her at once, and it flashes at a hit", () => {
    const { boss, draw, parry } = show({ state: "raising", stateTicks: 30 });
    expect(parry.visible).toBe(true);
    const raised: unknown = parry.material.uniforms.set!.value;
    Object.assign(boss, { state: "parrying", riposteTicks: 10 });
    draw();
    expect(parry.material.uniforms.set!.value).toBeGreaterThan(Number(raised));
    expect(parry.material.uniforms.flash!.value).toBeGreaterThan(0);
    expect(parry.position.y).toBeLessThan(boss.y);
    boss.state = "hovering";
    draw();
    expect(parry.visible).toBe(false);
  });

  it("draws each mark one time before the fight, then only the marks that she needs", () => {
    const { warm, view } = show({});
    expect(warm).toBe(true);
    expect(view.object.children.filter((mesh) => mesh.visible)).toHaveLength(1);
    expect(view.object.children.every((mesh) => Math.abs(mesh.position.x) < 900)).toBe(true);
  });

  it("each wasp of the phalanx has a lane", () => {
    const { state, draw, thrusts } = show({});
    callGuard(state, 0);
    const guards = livingGuards(state);
    guards.slice(0, 3).forEach((guard) => {
      guard.state = "aiming";
    });
    guards[3]!.state = "thrusting";
    draw();
    expect(thrusts.filter((lane) => lane.visible)).toHaveLength(4);
    expect(thrusts[3]!.material.uniforms.lunging!.value).toBe(1);
  });

  it("in the last phase, the day comes in with her cry, and scraps of paper blow", () => {
    const { boss, draw, day, scraps } = show({ phase: 4 });
    expect(day.visible).toBe(false);
    Object.assign(boss, {
      phase: 5,
      state: "raging",
      stateTicks: (WASP_QUEEN.rageSeconds / 2) * TICKS_PER_SECOND,
    });
    draw();
    expect(day.material.uniforms.strength!.value).toBeCloseTo(0.5);
    boss.state = "hovering";
    draw();
    expect(day.material.uniforms.strength!.value).toBe(1);
    expect(scraps.visible).toBe(true);
  });

  it("after her death, the holes and the day stay until the hall is gone", () => {
    const { state, view, draw, cells, day, lane } = show({
      phase: 5,
      cells: [cell({ ticks: 130, broken: true }), cell({ q: 1 })],
    });
    expect(countOf(cells)).toBe(2);
    state.enemies = [];
    draw(0, 80);
    expect(view.object.visible).toBe(true);
    expect(view.object.position.y).toBe(-80);
    expect(countOf(cells)).toBe(1);
    expect(day.visible).toBe(true);
    expect(lane.visible).toBe(false);
    // In another place, or in a new game, they are gone.
    view.reset();
    draw(0, 0);
    expect(view.object.visible).toBe(false);
  });
});

describe("the looks of the cells", () => {
  it("a cell can be open and bulge again at the same time", () => {
    const [look, ...rest] = cellLooks([cell({ ticks: 180 }), cell(), cell({ ticks: 144 })]);
    expect(rest).toHaveLength(0);
    expect(look).toMatchObject({ x: 0, y: COMB.originY, warn: 0.5, since: 0.2 });
  });

  it("a cell that still waits for its warning does not show", () => {
    expect(cellLooks([cell({ ticks: -5 })])).toEqual([]);
  });
});
