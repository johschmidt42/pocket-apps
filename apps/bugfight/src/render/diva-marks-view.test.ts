import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh, ShaderMaterial } from "three";
import { DIVA } from "../content/diva.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { blossomAt } from "../sim/diva-body.ts";
import { callChoir, choirOf } from "../sim/diva-choir.ts";
import { newRing } from "../sim/diva-song.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { createState, type Diva } from "../sim/state.ts";
import { createDivaMarksView } from "./diva-marks-view.ts";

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

/** The view of a fight with the Diva in this state. */
function show(changes: Partial<Diva> = {}, chorus = false) {
  const state = createState(1, BOSS_WAVES.diva);
  const boss = state.enemies.find((enemy): enemy is Diva => enemy.kind === "diva")!;
  Object.assign(boss, { state: "resting", stateTicks: 0, blossom: 1, ...blossomAt(1) }, changes);
  if (boss.state === "singing") boss.rings = [newRing(boss, 0), newRing(boss, 1)];
  if (chorus) {
    callChoir(state);
    for (const shell of choirOf(state)) shell.ring = 90;
  }
  const view = createDivaMarksView();
  const update = () => {
    view.update(state, 0, 1 / 60);
  };
  update();
  const count = (name: string) =>
    (view.object.getObjectByName(name) as Mesh<InstancedBufferGeometry>).geometry.instanceCount;
  const isVisible = (name: string) => view.object.getObjectByName(name)!.visible;
  return { view, state, boss, update, count, isVisible };
}

describe("the stage and the marks of the Diva", () => {
  it("show only in her fight, and the blossoms stay after her death", () => {
    const other = createDivaMarksView();
    other.update(createState(1, FIRST_WAVE), 0, 0.1);
    expect(other.object.visible).toBe(false);
    other.dispose();
    const { view, state, update, count, isVisible } = show();
    expect(view.object.visible).toBe(true);
    expect(count("blossoms")).toBe(3);
    expect(count("petals")).toBe(3 * DIVA.petals);
    expect(count("rings")).toBe(0);
    expect(isVisible("note") || isVisible("lane")).toBe(false);
    state.enemies = [];
    update();
    expect(count("blossoms")).toBe(3);
    view.reset();
    update();
    expect(view.object.visible).toBe(false);
    view.dispose();
  });

  it("show the closed bud over her at the start", () => {
    const { count } = show({ state: "entering" });
    expect(count("bud")).toBe(DIVA.petals);
    expect(count("petals")).toBe(2 * DIVA.petals);
  });

  it("light the petal of the next gap with a beam: two in phase 2, none after the last beat", () => {
    const now = { state: "singing", stateTicks: ticksOf(DIVA.song.leadSeconds + 0.3) } as const;
    const first = show({ ...now, fired: 1 });
    expect(first.count("beams")).toBe(1);
    expect(first.count("rings")).toBe(2);
    expect(show({ ...now, fired: 1, phase: 2, petal: -2 }).count("beams")).toBe(2);
    expect(show({ ...now, stateTicks: 5, fired: 0 }).count("beams")).toBe(1);
    expect(show({ ...now, fired: DIVA.phases[1].beats }).count("beams")).toBe(0);
  });

  it("show the holes of broken drums, echoes and the rings of the chorus", () => {
    const drums = { right: { hitPoints: 0 }, left: { hitPoints: 0 } };
    const { boss, update, count } = show({ state: "singing", drums, phase: 2 }, true);
    expect(count("rings")).toBe(2 + 4);
    boss.rings[0]!.echo = true;
    boss.drums.left.hitPoints = 10;
    update();
    expect(count("rings")).toBe(6);
  });

  it("show the breath with its dust and the petal in the air, then the wall of sound", () => {
    const breath = show({ state: "breathing", stateTicks: 120 });
    expect(breath.isVisible("note")).toBe(true);
    expect(breath.count("shield")).toBe(1);
    expect(breath.count("motes")).toBeGreaterThan(10);
    const note = show({ state: "belting", stateTicks: 20 });
    const { uniforms } = (note.view.object.getObjectByName("note") as Mesh<never, ShaderMaterial>)
      .material;
    expect((uniforms.note!.value as { y: number }).y).toBeGreaterThan(200);
    expect(note.count("motes")).toBe(0);
  });

  it("show the lane of a dive along her way: it fills, then it is fixed, then it fades", () => {
    const way = { fromX: 0, fromY: 190, toX: 480, toY: 135, bendX: 0, bendY: -760 };
    const laneOf = (changes: Partial<Diva>) => {
      const { view, isVisible } = show({ ...way, ...changes });
      expect(isVisible("lane")).toBe(true);
      const lane = view.object.getObjectByName("lane") as Mesh<never, ShaderMaterial>;
      return lane.material.uniforms.lane!.value as { x: number; y: number; z: number };
    };
    const early = laneOf({ state: "aiming", stateTicks: 12 });
    expect(early).toMatchObject({ y: 0, z: 1 });
    expect(early.x).toBeLessThan(1);
    expect(laneOf({ state: "aiming", stateTicks: 80 })).toMatchObject({ x: 1, y: 1 });
    expect(laneOf({ state: "diving", stateTicks: 24 }).z).toBeLessThan(1);
  });
});
