import { describe, expect, test } from "vitest";
import { FRUIT_FLY, type SwarmAttack } from "../content/flies.ts";
import { WAVES } from "../content/waves.ts";
import { dodgeSwarms } from "./bot-flies.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isLootless } from "./enemy-kinds.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { swarmOf, waveWidth } from "./fly-swarms.ts";
import { cloudsOf } from "./fruitflies.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type FlySwarm, type Fruitfly, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const fliesOf = (state: GameState): Fruitfly[] =>
  state.enemies.filter((enemy): enemy is Fruitfly => enemy.kind === "fruitfly");

/** A game whose cloud makes this shape next. Seven is at `x`, and nothing can hurt him. */
function cloud(shape: SwarmAttack, x = 0): { state: GameState; swarm: FlySwarm } {
  for (let seed = 1; seed < 40; seed++) {
    const state = createState(seed, WAVES.fruitflies);
    state.player.immortal = true;
    state.player.x = x;
    runUntil(state, () => swarmOf(state, 0)?.phase === "gathering", 5);
    const swarm = swarmOf(state, 0)!;
    if (swarm.shape === shape) return { state, swarm };
  }
  throw new Error("No seed gives this shape.");
}

const toPhase = (state: GameState, swarm: FlySwarm, phase: FlySwarm["phase"]) =>
  runUntil(state, () => swarm.phase === phase, 6);

/** The distance from Seven to the nearest fly. */
const nearest = (state: GameState) =>
  Math.min(
    ...fliesOf(state).map((fly) => Math.hypot(fly.x - state.player.x, fly.y - state.player.y)),
  );

describe("the clouds of fruit flies", () => {
  test("stream in from a side, with pollen on each third fly", () => {
    const state = createState(1, WAVES.fruitflies);
    const flies = fliesOf(state);
    expect(flies).toHaveLength(60);
    expect(flies.every((fly) => Math.abs(fly.x) > FIELD.width / 2)).toBe(true);
    expect(flies.filter((fly) => !isLootless(fly))).toHaveLength(20);
    runUntil(state, () => fliesOf(state).every((fly) => fly.state === "swarming"), 2);
  });

  test("rest around Seven, not in him", () => {
    const state = createState(1, WAVES.fruitflies);
    state.player.immortal = true;
    state.player.y = 190;
    runUntil(state, () => state.tick > ticksOf(1.2), 2);
    let least = Infinity;
    runUntil(
      state,
      () => {
        least = Math.min(least, nearest(state));
        return state.tick > ticksOf(2.4);
      },
      3,
    );
    expect(least).toBeGreaterThan(45);
  });

  test("shoot as an arrow along the height of Seven, across the field", () => {
    const { state, swarm } = cloud("arrow", 200);
    expect(swarm.side).toBe(1);
    toPhase(state, swarm, "warning");
    expect(Math.abs(swarm.y - state.player.y)).toBeLessThan(10);
    expect(nearest(state)).toBeGreaterThan(300);
    toPhase(state, swarm, "striking");
    let least = Infinity;
    runUntil(
      state,
      () => {
        least = Math.min(least, nearest(state));
        return swarm.phase === "resting";
      },
      3,
    );
    expect(least).toBeLessThan(30);
  });

  test("close a ring around Seven with a gap, then pull it tight", () => {
    const { state, swarm } = cloud("ring", 200);
    toPhase(state, swarm, "warning");
    runUntil(state, () => swarm.ticks >= ticksOf(FRUIT_FLY.ring.warnSeconds) - 1, 1);
    const { radius } = FRUIT_FLY.ring;
    const flies = fliesOf(state);
    const far = flies.map((fly) => Math.hypot(fly.x - swarm.x, fly.y - swarm.y));
    expect(Math.min(...far)).toBeGreaterThan(radius * 0.8);
    expect(Math.max(...far)).toBeLessThan(radius * 1.2);
    // No fly is in the gap, at the left: there, the field has more room.
    expect(swarm.side).toBe(-1);
    const inGap = flies.filter(
      (fly) => fly.x < swarm.x - radius * 0.8 && Math.abs(fly.y - swarm.y) < 100,
    );
    expect(inGap).toHaveLength(0);
    toPhase(state, swarm, "striking");
    runUntil(state, () => swarm.ticks >= ticksOf(FRUIT_FLY.ring.closeSeconds), 2);
    expect(nearest(state)).toBeLessThan(90);
  });

  test("sweep down as a wave on the side of Seven, and come back over the top", () => {
    const { state, swarm } = cloud("wave", 300);
    toPhase(state, swarm, "warning");
    expect(swarm.side).toBe(-1);
    // The other side of the field is free.
    const free = FIELD.width / 2 - waveWidth(60);
    expect(fliesOf(state).every((fly) => fly.x > free - 120)).toBe(true);
    toPhase(state, swarm, "resting");
    // The flies that were under the field are over it now.
    expect(fliesOf(state).every((fly) => fly.y > -FIELD.height / 2)).toBe(true);
    expect(fliesOf(state).filter((fly) => fly.y > FIELD.height / 2).length).toBeGreaterThan(40);
  });

  test("never make the same attack two times in a row", () => {
    const state = createState(3, WAVES.fruitflies);
    state.player.immortal = true;
    const shapes: string[] = [];
    for (let tick = 0; tick < 22 * TICKS_PER_SECOND; tick++) {
      for (const event of step(state, NO_INPUT)) {
        if (event.type === "swarm-form") shapes.push(event.shape);
      }
    }
    expect(shapes.length).toBeGreaterThanOrEqual(4);
    expect(shapes.some((shape, index) => shape === shapes[index + 1])).toBe(false);
  });

  test("get frightened when few are left: they attack no more", () => {
    const { state, swarm } = cloud("arrow");
    toPhase(state, swarm, "resting");
    state.enemies = state.enemies.slice(0, 8);
    step(state, NO_INPUT);
    expect(swarm).toMatchObject({ frightened: true, shape: "ball" });
    runUntil(state, () => swarm.ticks > ticksOf(9), 10);
    expect(swarm.phase).toBe("resting");
    expect(Math.abs(swarm.x)).toBeLessThan(400);
    state.enemies = [];
    step(state, NO_INPUT);
    expect(state.attacks.fruitfly.swarms).toHaveLength(0);
  });

  test("with many flies, there are two clouds, and only one attacks at a time", () => {
    const group = { count: 120, top: 190 };
    expect(cloudsOf(group)).toBe(2);
    const state = createState(1, { fruitflies: group });
    state.player.immortal = true;
    let most = 0;
    for (let tick = 0; tick < 8 * TICKS_PER_SECOND; tick++) {
      step(state, NO_INPUT);
      const busy = state.attacks.fruitfly.swarms.filter((swarm) => swarm.phase !== "resting");
      most = Math.max(most, busy.length);
    }
    expect(most).toBe(1);
  });

  test("open around a stone, and one stone takes up to four flies", () => {
    const state = createState(1, WAVES.fruitflies);
    state.player.immortal = true;
    runUntil(state, () => state.tick > ticksOf(1.6), 2);
    const swarm = swarmOf(state, 0)!;
    const [beside] = fliesOf(state);
    const x = swarm.x;
    const y = swarm.y - 200;
    Object.assign(beside!, { x: x + 35, y: y + 30, speedX: 0, speedY: 0 });
    state.seeds.push({
      x,
      y,
      prevX: x,
      prevY: y,
      speedX: 0,
      speedY: 1700,
      radius: 7,
      damage: 8,
      kind: "stone",
      pierce: 0,
      hit: [],
      finale: false,
    });
    // The same game without the stone.
    const calm = { ...structuredClone(state), seeds: [] };
    step(calm, NO_INPUT);
    step(state, NO_INPUT);
    expect(beside!.speedX).toBeGreaterThan(fliesOf(calm)[0]!.speedX);
    runUntil(state, () => state.seeds.length === 0, 1);
    const shot = 60 - fliesOf(state).length;
    expect(shot).toBeGreaterThanOrEqual(1);
    expect(shot).toBeLessThanOrEqual(FRUIT_FLY.stoneFlies);
  });

  test("the bot leaves each shape", () => {
    const want = (state: GameState) => ({ x: state.player.x, y: state.player.y });
    const arrow = cloud("arrow");
    toPhase(arrow.state, arrow.swarm, "warning");
    arrow.state.player.y = -300;
    expect(dodgeSwarms(arrow.state, want(arrow.state))!.y).toBeGreaterThan(arrow.swarm.y + 100);
    arrow.swarm.y = 0;
    arrow.state.player.y = 0;
    expect(dodgeSwarms(arrow.state, want(arrow.state))!.y).toBeLessThan(-100);
    const ring = cloud("ring");
    expect(dodgeSwarms(ring.state, want(ring.state))).toBeUndefined();
    toPhase(ring.state, ring.swarm, "warning");
    const out = dodgeSwarms(ring.state, want(ring.state))!;
    expect(Math.abs(out.x - ring.swarm.x)).toBeGreaterThan(FRUIT_FLY.ring.radius);
    // Out of the ring, it does not fly back in.
    ring.state.player.x = out.x;
    expect(dodgeSwarms(ring.state, ring.swarm)).toEqual(out);
    expect(dodgeSwarms(ring.state, out)).toBeUndefined();
    const wave = cloud("wave");
    const side = dodgeSwarms(wave.state, want(wave.state))!;
    expect(side.x * wave.swarm.side).toBeGreaterThan(200);
    expect(dodgeSwarms(wave.state, { x: 760 * wave.swarm.side, y: 0 })).toBeUndefined();
    wave.swarm.y = -440;
    expect(dodgeSwarms(wave.state, want(wave.state))).toBeUndefined();
  });
});
