import type { InstancedMesh, Mesh, MeshBasicMaterial } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { FOG_CROW } from "../content/fogcrow.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { crowThingsOf, throwThing } from "../sim/fogcrow-things.ts";
import { createState, type FogCrow } from "../sim/state.ts";
import { createFogCrowMarksView } from "./fogcrow-marks-view.ts";

const FRAME = 1 / 60;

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

/** The view of a fight with the crow in this state. */
function show(changes: Partial<FogCrow>) {
  const state = createState(1, BOSS_WAVES.fogcrow);
  state.enemies = state.enemies.filter(({ kind }) => kind !== "crowthing");
  const boss = state.enemies.find((enemy): enemy is FogCrow => enemy.kind === "fogcrow")!;
  const at = { x: 0, y: 200, prevX: 0, prevY: 200 };
  Object.assign(boss, { ...at, air: 0, state: "watching", stateTicks: 0 }, changes);
  const view = createFogCrowMarksView();
  const update = (seconds = FRAME) => {
    view.update(state, 1, seconds);
  };
  update();
  const [high, low, rest, feint, spot, ring] = view.object.children as Mesh<
    never,
    MeshBasicMaterial
  >[];
  const [holes, chevrons, lights, , birds, , stars, feathers, downs] = view.object.children.slice(
    6,
  ) as InstancedMesh[];
  return {
    ...{ view, state, boss, update },
    ...{ high: high!, low: low!, rest: rest!, feint: feint!, spot: spot!, ring: ring! },
    ...{ holes: holes!, chevrons: chevrons!, lights: lights!, birds: birds!, stars: stars! },
    ...{ feathers: feathers!, downs: downs! },
  };
}

describe("the shade and the marks of the Fog Crow", () => {
  it("show only in her fight, and not while she waits", () => {
    const view = createFogCrowMarksView();
    view.update(createState(1, FIRST_WAVE), 1, FRAME);
    expect(view.object.visible).toBe(false);
    expect(show({ state: "waiting" }).view.object.visible).toBe(false);
    const { view: fight, high, rest, ring } = show({});
    expect(fight.object.visible).toBe(true);
    // On the ground, a soft shade lies under her.
    expect(rest.visible).toBe(true);
    expect(high.visible).toBe(false);
    expect(ring.visible).toBe(false);
    fight.reset();
    expect(fight.object.visible).toBe(false);
    fight.dispose();
  });

  it("show her soft shade in the fog, and a dark one with a ring before she falls", () => {
    const early = show({ state: "gliding", air: 1, stateTicks: 10 });
    expect(early.high.visible).toBe(true);
    expect(early.low.visible).toBe(false);
    expect(early.ring.visible).toBe(false);
    const late = show({
      ...{ state: "gliding", air: 1, markX: 100, markY: -50 },
      stateTicks: ticksOf(FOG_CROW.shade.glideSeconds - 0.05),
    });
    expect(late.low.visible).toBe(true);
    expect(late.high.material.opacity).toBeLessThan(early.high.material.opacity);
    expect(late.ring.position.x).toBe(100);
    expect(late.ring.scale.x).toBeCloseTo(FOG_CROW.shade.thudRadius);
    expect(show({ state: "falling", air: 0.5 }).ring.visible).toBe(true);
  });

  it("show the shade of a feint paler, without a ring", () => {
    const place = { x: 200, y: 0, prevX: 200, prevY: 0 };
    const { feint, high, ring } = show({
      ...{ state: "gliding", air: 1, stateTicks: 10 },
      feint: { ...place, speedX: 900, speedY: 0 },
    });
    expect(feint.visible).toBe(true);
    expect(feint.material.opacity).toBeLessThan(high.material.opacity);
    expect(ring.visible).toBe(false);
  });

  it("show the mark of her beak: a ring that closes, and a hole after the blow that fades", () => {
    const early = show({ state: "aiming", markX: 50, markY: -200, stateTicks: 5 });
    const late = show({ state: "aiming", markX: 50, markY: -200, stateTicks: 110 });
    expect(late.ring.scale.x).toBeLessThan(early.ring.scale.x);
    expect(late.ring.material.opacity).toBeGreaterThan(early.ring.material.opacity);
    const { boss, update, holes, ring } = show({ state: "pecking", stateTicks: 1 });
    expect(ring.visible).toBe(true);
    expect(holes.count).toBe(0);
    boss.stateTicks = ticksOf(FOG_CROW.peck.strikeSeconds) + 1;
    update();
    update();
    expect(holes.count).toBe(1);
    boss.state = "watching";
    update(6);
    update();
    expect(holes.count).toBe(0);
  });

  it("show the lanes of her flock, and the crows in them", () => {
    const lane = { x: -1150, y: 0, aimX: 1, aimY: 0 };
    const flies = ticksOf(FOG_CROW.flock.warnSeconds + 0.5);
    const { chevrons, birds } = show({
      flock: [
        { ...lane, ticks: -5 },
        { ...lane, ticks: 40 },
        { ...lane, ticks: flies },
      ],
    });
    expect(chevrons.count).toBeGreaterThan(10);
    expect(birds.count).toBe(1);
  });
});

describe("the feathers and the shiny things", () => {
  it("draw her feathers of the shots, and no other shot", () => {
    const { state, update, feathers } = show({});
    for (const look of ["crowfeather", "crowblade", "shard"] as const)
      state.drops.push({
        ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: -100 },
        ...{ radius: 15, look },
      });
    update();
    expect(feathers.count).toBe(2);
  });

  it("show a pink light under a thing that hurts, and a glint on one that lies still", () => {
    const { state, update, lights, stars } = show({});
    throwThing(state, "cap", { x: 0, y: 0 }, { x: 0, y: -200 }, 1);
    update();
    expect(lights.count).toBe(1);
    expect(stars.count).toBe(0);
    const thing = crowThingsOf(state)[0]!;
    thing.state = "lying";
    update();
    expect(lights.count).toBe(0);
    expect(stars.count).toBe(1);
    thing.state = "fading";
    update();
    expect(stars.count).toBe(0);
  });

  it("throw clouds of feathers at her death, and the view ends when the last one is gone", () => {
    const { state, view, update, downs } = show({ state: "beating" });
    state.enemies = [];
    update();
    const first = downs.count;
    expect(first).toBeGreaterThan(10);
    for (let seconds = 0; seconds < BOSS_DEATH.blastSeconds; seconds += FRAME) update();
    update();
    expect(downs.count).toBeGreaterThan(first * 2);
    for (let seconds = 0; seconds < 4; seconds += FRAME) update();
    expect(view.object.visible).toBe(false);
  });
});
