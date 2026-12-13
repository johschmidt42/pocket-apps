import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Mesh, MeshBasicMaterial, ShaderMaterial } from "three";
import { STAG_BEETLE } from "../content/stagbeetle.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { createState, type StagBeetle } from "../sim/state.ts";
import { newRing } from "../sim/year-rings.ts";
import { createStagMarksView } from "./stag-marks-view.ts";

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
function show(changes: Partial<StagBeetle>) {
  const state = createState(1, BOSS_WAVES.stagbeetle);
  const boss = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
  Object.assign(boss, { state: "walking" }, changes);
  const view = createStagMarksView();
  view.update(state, 0.5, 0, false);
  const [sap, crack, lane, ...rest] = view.object.children as Mesh[];
  const arrows = rest.slice(0, 16);
  const [snap, ...rings] = rest.slice(16);
  return { state, boss, view, sap: sap!, crack: crack!, lane: lane!, arrows, snap: snap!, rings };
}

const visible = (things: readonly { visible: boolean }[]) =>
  things.filter((thing) => thing.visible).length;

describe("the marks of the stag beetle", () => {
  it("show only in his fight, and paint nothing in other games", () => {
    const view = createStagMarksView();
    view.update(createState(1, FIRST_WAVE), 0, 0, false);
    expect(view.object.visible).toBe(false);
    // He waits behind the map of the campaign: no flow of sap there.
    view.update(createState(1, BOSS_WAVES.stagbeetle), 0, 0, false);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("the flow of sap comes with the ground", () => {
    const { state, view, sap, crack, lane, snap, rings } = show({});
    expect(view.object.visible).toBe(true);
    const { y } = sap.position;
    view.update(state, 0, 300, false);
    expect(sap.position.y).toBe(y + 300);
    expect(sap.visible).toBe(true);
    // On his stump, the picture of the stump has the sap.
    view.update(state, 0, 300, true);
    expect(sap.visible).toBe(false);
    expect(visible([crack, lane, snap, ...rings])).toBe(0);
    view.dispose();
  });

  it("the two antlers of the snap close around the reach, and tremble when the mark is fixed", () => {
    const { state, boss, view, snap } = show({
      state: "opening",
      stateTicks: 10,
      markX: 50,
      markY: -100,
      aimX: 0,
      aimY: -1,
    });
    expect(snap.visible).toBe(true);
    expect(snap.position.x).toBe(50);
    const [, right, left] = snap.children;
    const open = right!.rotation.z;
    expect(open).toBeGreaterThan(0.3);
    expect(left!.rotation.z).toBeCloseTo(-open);
    boss.state = "lunging";
    view.update(state, 0, 0, false);
    expect(Math.abs(right!.rotation.z)).toBeLessThan(0.05);
  });

  it("the crack shows where the antlers stick, and it fades. After a snap that caught Seven, there is none", () => {
    const { state, boss, view, crack } = show({ state: "stuck", markX: 70, markY: -200 });
    expect(crack.visible).toBe(true);
    expect(crack.position.x).toBe(70);
    const material = crack.material as MeshBasicMaterial;
    expect(material.opacity).toBe(1);
    boss.state = "returning";
    boss.stateTicks = 60;
    view.update(state, 0, 0, false);
    expect(material.opacity).toBeLessThan(1);
    boss.caught = true;
    view.update(state, 0, 0, false);
    expect(crack.visible).toBe(false);
  });

  it("arrows run along the lane of his flight", () => {
    const lane = { fromX: -1000, fromY: 0, toX: 1000, toY: 0 };
    const { state, boss, view, lane: shadow, arrows } = show({ state: "aiming", ...lane });
    expect(shadow.visible).toBe(true);
    expect(shadow.scale.x).toBe(2000);
    expect(visible(arrows)).toBeGreaterThan(8);
    expect(visible(arrows)).toBeLessThan(arrows.length);
    const { x } = arrows[0]!.position;
    state.tick += 12;
    boss.state = "charging";
    view.update(state, 0, 0, false);
    expect(arrows[0]!.position.x).toBeGreaterThan(x);
  });

  it("each wave has its picture, between its place one tick before and its place now", () => {
    const ring = { ...newRing({ x: 10, y: 210 }, 1), prevRadius: 400, radius: 402 };
    const { view, rings } = show({ rings: [ring, newRing({ x: 0, y: 210 }, 2)] });
    expect(visible(rings)).toBe(2);
    expect(rings[0]!.position.x).toBe(10);
    const { uniforms } = rings[0]!.material as ShaderMaterial;
    expect(uniforms.radius?.value).toBe(401);
    expect(uniforms.fade?.value).toBe(1);
    const young = (rings[1]!.material as ShaderMaterial).uniforms;
    expect(young.radius?.value).toBe(STAG_BEETLE.ring.start);
    expect(young.fade?.value).toBeLessThan(1);
    view.dispose();
  });
});
