import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstancedBufferGeometry, Mesh, MeshBasicMaterial } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { ROACH_LIGHT, ROACH_POTATO } from "../content/roachking.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { openValve, throwBone, throwPotato } from "../sim/roachking-things.ts";
import { atAttack, roachFight, strutting } from "../sim/roachking-testing.ts";
import { createState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createRoachKingHallView } from "./roachking-hall-view.ts";
import { createRoachKingThingsView } from "./roachking-things-view.ts";

/** A fake 2D canvas: jsdom has none. See `cream-cake-view.test.ts`. */
function fakeContext(): CanvasRenderingContext2D {
  const fields: Record<string | symbol, unknown> = {};
  const context = new Proxy(fields, {
    get: (target, name) =>
      name in target ? target[name] : () => ({ addColorStop: vi.fn(), setTransform: vi.fn() }),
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

type Picture = Mesh<never, MeshBasicMaterial>;

describe("the hall of the Cockroach King", () => {
  /** The parts of the hall in their order: 3 of the floor, 3 of the heat, 4 dents, the cord, the ball and the lamp. */
  const partsOf = (view: ReturnType<typeof createRoachKingHallView>) => {
    const children = view.object.children as Picture[];
    const [cordEdge, cord, shine, ball, halo, lamp] = children.slice(10);
    return {
      heat: children.slice(3, 6),
      dents: children.slice(6, 10),
      ...{ cordEdge: cordEdge!, cord: cord!, shine: shine!, ball: ball!, halo: halo!, lamp: lamp! },
    };
  };

  it("shows only in his fight, and paints nothing in other games", () => {
    const view = createRoachKingHallView();
    view.update(createState(1, FIRST_WAVE), 0.016, 0);
    expect(view.object.visible).toBe(false);
    view.update(roachFight().state, 0.016, 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("comes in with the ground. The ball hangs at its place and shines when the switch is ready", () => {
    const { state } = strutting(1);
    const view = createRoachKingHallView();
    view.update(state, 0.016, 250);
    expect(view.object.position.y).toBe(250);
    const { ball, shine, halo } = partsOf(view);
    expect([ball.position.x, ball.position.y]).toEqual([ROACH_LIGHT.ball.x, ROACH_LIGHT.ball.y]);
    expect(shine.material.opacity).toBeGreaterThan(0.3);
    expect(halo.material.opacity).toBe(0);
    const [lamp] = state.lamps;
    Object.assign(lamp!, { flareTicks: 200, shine: 1, swingTicks: 110 });
    view.update(state, 0.016, 0);
    expect(shine.material.opacity).toBe(0);
    expect(halo.material.opacity).toBeGreaterThan(0.5);
    expect(ball.position.x).not.toBe(ROACH_LIGHT.ball.x);
    view.dispose();
  });

  it("the pipes glow in phase 3, each run against the boiler leaves a dent, and a new game starts cold", () => {
    const { state, boss } = strutting(3);
    boss.dents = 2;
    const view = createRoachKingHallView();
    view.update(state, 0.016, 0);
    for (let frame = 0; frame < 4; frame++) view.update(state, 1, 0);
    const { heat, dents } = partsOf(view);
    expect(heat.every((mesh) => mesh.visible && mesh.material.opacity > 0.2)).toBe(true);
    expect(dents.filter(({ visible }) => visible)).toHaveLength(2);
    view.reset();
    boss.phase = 1;
    boss.dents = 0;
    view.update(state, 0.016, 0);
    expect(heat.some(({ visible }) => visible)).toBe(false);
    expect(dents.some(({ visible }) => visible)).toBe(false);
    view.dispose();
  });
});

describe("the things of the Cockroach King", () => {
  /** In their order: 4 bones with 3 parts, 3 potatoes with 3 parts, the mark, the shadow, 2 signs, the crown, lanes, steam. */
  const partsOf = (view: ReturnType<typeof createRoachKingThingsView>) => {
    const children = view.object.children as Picture[];
    const [target, shadow, curse, question, crown, lanes, steam] = children.slice(21);
    const steamCount = () => (steam!.geometry as unknown as InstancedBufferGeometry).instanceCount;
    const laneCount = () => (lanes as unknown as Mesh).geometry.drawRange.count;
    return {
      ...{ bone: children[2]!, potato: children[14]!, ring: children[12]! },
      ...{ target: target!, shadow: shadow!, curse: curse!, question: question!, crown: crown! },
      ...{ steamCount, laneCount },
    };
  };

  it("shows only in his fight", () => {
    const view = createRoachKingThingsView();
    view.update(createState(1, FIRST_WAVE), 0.016, 0);
    expect(view.object.visible).toBe(false);
    view.update(roachFight().state, 0.016, 0);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("shows a bone, a potato with the ring of its next landing, and the steam of a valve", () => {
    const { state, boss } = strutting(1);
    const view = createRoachKingThingsView();
    view.update(state, 0.016, 0);
    const parts = partsOf(view);
    expect([parts.bone.visible, parts.potato.visible, parts.steamCount()]).toEqual([
      false,
      false,
      0,
    ]);
    throwBone(boss, boss, state.player, 1);
    throwPotato(boss, boss, state.player);
    openValve(boss, 0, []);
    boss.bones[0]!.ticks = 60;
    Object.assign(boss.potatoes[0]!, { ticks: 60, hops: ROACH_POTATO.hops - 1 });
    boss.jets[0]!.ticks = 60;
    view.update(state, 0.016, 0);
    expect([parts.bone.visible, parts.potato.visible, parts.steamCount()]).toEqual([true, true, 1]);
    expect(parts.ring.position.x).toBe(boss.potatoes[0]!.toX);
    view.dispose();
  });

  it("the order of the head shows the lane of the next run. The run itself shows it too", () => {
    const { state, boss } = atAttack(2, "charge");
    const view = createRoachKingThingsView();
    view.update(state, 0.016, 0);
    const parts = partsOf(view);
    expect(parts.laneCount()).toBeGreaterThan(0);
    expect(parts.target.visible).toBe(true);
    runUntil(state, () => boss.state === "charging", 3);
    view.update(state, 0.016, 0);
    expect(parts.laneCount()).toBeGreaterThan(0);
    expect(parts.target.visible).toBe(false);
    boss.state = "strutting";
    view.update(state, 0.016, 0);
    expect(parts.laneCount()).toBe(0);
    view.dispose();
  });

  it("his shadow flies before him, and signs show over his head", () => {
    const flying = atAttack(3, "flutter");
    const view = createRoachKingThingsView();
    view.update(flying.state, 0.016, 0);
    const parts = partsOf(view);
    expect(parts.shadow.visible).toBe(true);
    const { state, head } = strutting(2);
    for (const [now, sign] of [
      ["cursing", parts.curse],
      ["confused", parts.question],
    ] as const) {
      Object.assign(head, { state: now, stateTicks: 60 });
      view.update(state, 0.016, 0);
      expect([parts.curse, parts.question].filter(({ visible }) => visible)).toEqual([sign]);
    }
    view.dispose();
  });

  it("at his death, all his things are gone, and his crown rolls and lies still", () => {
    const { state, boss } = strutting(3);
    throwBone(boss, boss, state.player, 1);
    throwPotato(boss, boss, state.player);
    const view = createRoachKingThingsView();
    view.update(state, 0.016, 0);
    const parts = partsOf(view);
    state.enemies = [];
    view.update(state, 1, 0);
    expect([parts.bone.visible, parts.potato.visible, parts.crown.visible]).toEqual([
      false,
      false,
      false,
    ]);
    view.update(state, BOSS_DEATH.blastSeconds, 0);
    expect(parts.crown.visible).toBe(true);
    const { x } = parts.crown.position;
    view.update(state, 4, 0);
    expect(parts.crown.position.x).not.toBe(x);
    const still = parts.crown.position.y;
    view.update(state, 1, 0);
    expect(parts.crown.position.y).toBeCloseTo(still);
    view.update(state, 1, -80);
    expect(parts.crown.position.y).toBeCloseTo(still - 80);
    view.reset();
    view.update(state, ticksOf(1), 0);
    expect(parts.crown.visible).toBe(false);
    view.dispose();
  });
});
