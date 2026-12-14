import { describe, expect, test } from "vitest";
import { DEATHWATCH as BOSS } from "../content/deathwatch.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { newBarrel, toField } from "./deathwatch-barrel.ts";
import { newClock } from "./deathwatch-clock.ts";
import {
  moveDeathwatchPart,
  partCircles,
  partDamage,
  partRadius,
  partSparks,
  strikePart,
} from "./deathwatch-parts.ts";
import { dropHands, hangPendulum, newPart, shootCork } from "./deathwatch-things.ts";
import { deathwatchOf } from "./deathwatch.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type Deathwatch, type DeathwatchPart } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";

/** The fight. The beetle waits in its barrel and does not attack. */
function fight(changes: Partial<Deathwatch> = {}) {
  const state = createState(1, BOSS_WAVES.deathwatch, { again: true });
  Object.assign(state.player, { x: 700, y: -400, immortal: true });
  const boss = deathwatchOf(state)!;
  boss.barrel = { ...newBarrel(BOSS.barrel.y), turn: 0 };
  Object.assign(boss, { state: "inside", stateTicks: 1, attackTicks: 1e6, ...changes });
  const part = (role: DeathwatchPart["role"]) =>
    state.enemies.find(
      (enemy): enemy is DeathwatchPart => enemy.kind === "deathwatchpart" && enemy.role === role,
    );
  return { state, boss, part };
}

describe("the barrel as a target", () => {
  test("a hit breaks the piece of the stave, and a part of it goes through to the beetle", () => {
    const { state, boss, part } = fight();
    runFor(state, 0.05);
    const barrel = part("barrel")!;
    const before = boss.hitPoints;
    barrel.struck = toField(boss.barrel!, { u: 0, v: -120 });
    hurt(state, barrel, 100, []);
    expect(boss.barrel!.staves[1]).toBe(BOSS.barrel.stave - 100);
    expect(before - boss.hitPoints).toBeCloseTo(100 * BOSS.damage.stave);
    const events: SimEvent[] = [];
    hurt(state, barrel, 200, events);
    expect(events.filter(({ type }) => type === "deathwatch-stave")).toHaveLength(1);
    // Through the hole, the stone hurts more, and it breaks the stave behind it.
    const now = boss.hitPoints;
    hurt(state, barrel, 100, []);
    expect(now - boss.hitPoints).toBeCloseTo(100 * BOSS.damage.hole);
    expect(boss.barrel!.staves[1 + BOSS.barrel.columns]).toBe(BOSS.barrel.stave - 100);
    // All staves are gone: the stones still count.
    boss.barrel!.staves.fill(0);
    const left = boss.hitPoints;
    barrel.struck = null;
    hurt(state, barrel, 100, []);
    expect(boss.hitPoints).toBeLessThan(left);
  });

  test("is no target before the fight starts, and it stands in the way of the stones", () => {
    const barrel = newPart("barrel", { x: 0, y: 0 }, { state: "waiting" });
    expect(partDamage(barrel, 10)).toBe(0);
    expect(partDamage({ ...barrel, state: "there" }, 10)).toBe(10);
    expect(partCircles(barrel)).toHaveLength(5);
    expect(partRadius(barrel)).toBeGreaterThan(0);
  });
});

describe("the cork", () => {
  test("bounces off the edges and the barrel, then it is gone", () => {
    const { state, boss, part } = fight();
    boss.barrel!.turn = 0;
    shootCork(state, boss.barrel!);
    const events = runUntil(state, () => part("cork") === undefined, 20);
    const bounces = events.filter(({ type }) => type === "deathwatch-bounce");
    expect(bounces.length).toBe(BOSS.cork.bounces);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died" }));
  });

  test("a stone pushes it, and it can break", () => {
    const { state, boss, part } = fight();
    shootCork(state, boss.barrel!);
    const cork = part("cork")!;
    const before = cork.speedY;
    strikePart(cork, { x: cork.x - 10, y: cork.y - 30 });
    expect(cork.speedY).toBe(before + BOSS.cork.push);
    expect(cork.speedX).toBeGreaterThan(10);
    expect(partSparks(cork)).toBe(false);
    expect(partRadius(cork)).toBe(BOSS.cork.radius);
    expect(partCircles(cork)).toEqual([]);
    const life = boss.hitPoints;
    hurt(state, cork, 1000, []);
    expect(boss.hitPoints).toBe(life);
  });
});

describe("the hands and the pendulum", () => {
  test("the hands follow the clock. They do not hurt until it goes, and stones only make sparks", () => {
    const { state, boss, part } = fight({ barrel: null, clock: newClock(), state: "bursting" });
    dropHands(state);
    runFor(state, 0.05);
    const long = part("long")!;
    expect(long.state).toBe("ready");
    Object.assign(boss, { state: "ticking", stateTicks: 0 });
    runFor(state, 1);
    expect(long).toMatchObject({ state: "there", turn: boss.clock!.long });
    expect(partDamage(long, 10)).toBe(0);
    expect(partSparks(long)).toBe(true);
    expect(partRadius(part("short")!)).toBe(0);
    expect(partCircles(long).length).toBeGreaterThan(partCircles(part("short")!).length);
    boss.clock = null;
    Object.assign(boss, { state: "hovering", attackTicks: 1e6 });
    runFor(state, 0.02);
    expect(part("long")).toBeUndefined();
  });

  test("the disc swings on, and says when it swings back", () => {
    const { state, part } = fight({ barrel: null, state: "hovering", phase: 3 });
    hangPendulum(state);
    const events = runFor(state, 2);
    expect(events.filter(({ type }) => type === "deathwatch-swing")).toHaveLength(1);
    expect(part("disc")!.state).toBe("there");
    expect(partRadius(part("disc")!)).toBe(BOSS.pendulum.radius);
    expect(partCircles(part("disc")!)).toEqual([]);
  });

  test("without the beetle, a thing does not move", () => {
    const { state, part } = fight();
    const barrel = part("barrel")!;
    state.enemies = [barrel];
    moveDeathwatchPart(state, barrel, []);
    expect(barrel.state).toBe("waiting");
  });
});
