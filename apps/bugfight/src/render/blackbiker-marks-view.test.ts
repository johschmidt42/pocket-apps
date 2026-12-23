import type { InstancedMesh, Mesh, MeshBasicMaterial } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BLACK_BIKER } from "../content/blackbiker.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { roadOf } from "../sim/blackbiker-roads.ts";
import { createState, type BikerBee, type BlackBiker } from "../sim/state.ts";
import { createBikerMarksView } from "./blackbiker-marks-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas: a fake one that takes each call.
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get: (target, name) => target[name] ?? (() => ({ addColorStop: vi.fn() })),
    set(target, name, value) {
      target[name] = value;
      return true;
    },
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

const road = roadOf("hairpin", { x: 0, y: 205 }, { x: 0, y: -300 }, 1, 205);

/** The view of a fight with the biker in this state. */
function show(changes: Partial<BlackBiker>) {
  const state = createState(1, BOSS_WAVES.blackbiker);
  const boss = state.enemies.find((enemy): enemy is BlackBiker => enemy.kind === "blackbiker")!;
  Object.assign(boss, { x: 0, y: 205, aimX: 0, aimY: -1, state: "idling" }, changes);
  const view = createBikerMarksView();
  view.update(state, 1 / 60);
  const [shadow, ring, ...rest] = view.object.children;
  const [skids, dust, puffs, dots, embers] = rest as InstancedMesh[];
  return {
    ...{ view, state, boss, skids: skids!, dust: dust!, puffs: puffs!, dots: dots! },
    embers: embers!,
    shadow: shadow as Mesh<never, MeshBasicMaterial>,
    ring: ring as Mesh<never, MeshBasicMaterial>,
  };
}

describe("the marks of the Black Biker", () => {
  it("show only in its fight, and not while it waits", () => {
    const view = createBikerMarksView();
    view.update(createState(1, FIRST_WAVE), 0.1);
    expect(view.object.visible).toBe(false);
    expect(show({ state: "waiting" }).view.object.visible).toBe(false);
    const idle = show({});
    expect(idle.view.object.visible).toBe(true);
    expect(idle.shadow.visible).toBe(true);
    for (const mark of [idle.ring, idle.dust, idle.dots]) expect(mark.visible).toBe(false);
    idle.view.reset();
    idle.view.dispose();
  });

  it("show its shadow alone on the ground in the entrance: first to the right, then to the left", () => {
    const { arrival, passSeconds } = { arrival: 4.5 * 0.72 + 0.35, passSeconds: 0.75 };
    const at = (seconds: number) =>
      show({ state: "entering", stateTicks: Math.round(seconds * 120) }).shadow;
    expect(at(1).visible).toBe(false);
    expect(at(arrival + 0.1).position.x).toBeLessThan(at(arrival + 0.4).position.x);
    const first = at(arrival + 0.3);
    const second = at(arrival + passSeconds + 0.3);
    expect(second.material.opacity).toBeGreaterThan(first.material.opacity);
    expect(second.rotation.z).toBeCloseTo(Math.PI);
    expect(show({ state: "inside" }).shadow.visible).toBe(false);
  });

  it("grow the road out of dust and dots while it revs up, and a second road later", () => {
    const early = show({ state: "revving", stateTicks: 20, road });
    const late = show({ state: "revving", stateTicks: 100, road });
    expect(late.dust.count).toBeGreaterThan(early.dust.count);
    expect(late.dots.count).toBeGreaterThan(5);
    const two = show({ state: "revving", stateTicks: 100, road, nextRoad: road });
    expect(two.dust.count).toBeGreaterThan(late.dust.count);
    const racing = show({ state: "racing", along: 700, road });
    expect(racing.dust.count).toBeLessThan(late.dust.count);
    expect(show({ state: "racing", road, nextRoad: road }).dust.count).toBeGreaterThan(
      racing.dust.count,
    );
  });

  it("leave dust and skid marks behind it in a curve: they fade", () => {
    const { view, state, boss, puffs, skids } = show({ state: "racing", road, along: 0 });
    const bend = road.findIndex((point) => point.bend !== 0) * 12 + 24;
    for (let step = 0; step < 40; step++) {
      boss.along = bend + step * 4;
      boss.x += 12;
      view.update(state, 1 / 60);
    }
    expect(puffs.count).toBeGreaterThan(10);
    expect(skids.count).toBeGreaterThan(20);
    boss.state = "idling";
    for (let second = 0; second < 5; second++) view.update(state, 1);
    expect(puffs.visible).toBe(false);
    expect(skids.visible).toBe(false);
  });

  it("have a limit: a long ride and a jump of place do not fill them", () => {
    const { view, state, boss, puffs, skids } = show({ state: "skidding" });
    for (let step = 0; step < 300; step++) {
      boss.x = (step % 50) * 60 - 1500;
      view.update(state, 1 / 240);
    }
    expect(puffs.count).toBeLessThanOrEqual(130);
    expect(skids.count).toBeLessThanOrEqual(200);
  });

  it("show the ring and the line of the ram, the sparks of its exhaust, and the darts of the gang", () => {
    const aim = { state: "aiming", markX: 100, markY: -300 } as const;
    const early = show({ ...aim, stateTicks: 30 });
    const late = show({ ...aim, stateTicks: 130 });
    expect(early.ring.position.x).toBe(100);
    expect(late.ring.scale.x).toBeLessThan(early.ring.scale.x);
    expect(late.dust.count).toBeGreaterThan(early.dust.count);
    const ember = { x: 0, y: 0, ticks: BLACK_BIKER.race.emberSeconds * 60 };
    const hot = show({ phase: 3, embers: Array.from({ length: 80 }, () => ember) });
    expect(hot.embers.count).toBe(60);

    const { view, state, dots } = show({});
    state.enemies.push({
      ...{ kind: "bikerbee", id: 9, x: 0, y: 0, prevX: 0, prevY: 0, hitPoints: 100 },
      ...{ state: "aiming", stateTicks: 40, delayTicks: 0, gasTicks: 0, aimX: 0, aimY: -1 },
    } as BikerBee);
    view.update(state, 0);
    expect(dots.count).toBeGreaterThan(5);
  });
});
