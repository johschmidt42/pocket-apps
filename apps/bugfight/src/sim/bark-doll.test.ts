import { describe, expect, test } from "vitest";
import { MUZZLE_Y } from "../content/tuning.ts";
import { BARK_DOLL, SPECIAL } from "../content/weapons.ts";
import { BOSS_WAVES, FIRST_ANTS, WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { startKamikazeAttacks } from "./kamikazes.ts";
import { createState, type GameState, type Kamikaze } from "./state.ts";
import { step } from "./step.ts";
import { aimPointOf } from "./target.ts";
import { runUntil } from "./testing.ts";

const SPECIAL_INPUT: Input = { ...NO_INPUT, special: true };

/** A game with one ant far away that never spits, and Seven with the bark doll. */
function withDoll(): GameState {
  const state = createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } });
  const ant = state.enemies[0]!;
  Object.assign(ant, { state: "formation", x: 700, y: 400 });
  state.player.special = "doll";
  state.player.immortal = true;
  return state;
}

/** Seven throws the doll, and the game runs until it stands. */
function throwDoll(state: GameState): SimEvent[] {
  const events = step(state, SPECIAL_INPUT);
  for (let tick = 0; tick < 30 && state.doll === null; tick++)
    events.push(...step(state, NO_INPUT));
  return events;
}

describe("the bark doll", () => {
  test("lands just above Seven, and stands there for 5 seconds; then it breaks", () => {
    const state = withDoll();
    const { x, y } = state.player;
    const events = throwDoll(state);
    expect(events.map(({ type }) => type)).toEqual(
      expect.arrayContaining(["special-fired", "doll-burst"]),
    );
    expect(state.doll).toMatchObject({ x, size: 1 });
    expect(state.doll!.y).toBeCloseTo(y + MUZZLE_Y + BARK_DOLL.reach, -1);
    expect(state.player.charges).toBe(SPECIAL.charges - 1);
    // It stays where it is: Seven flies away from it.
    state.player.x += 200;
    const later: SimEvent[] = [];
    for (let tick = 0; tick < BARK_DOLL.standSeconds * TICKS_PER_SECOND; tick++) {
      later.push(...step(state, NO_INPUT));
    }
    expect(later.some(({ type }) => type === "doll-broken")).toBe(true);
    expect(state.doll).toBeNull();
  });

  test("stands longer and is larger with a step of its power", () => {
    const state = withDoll();
    state.player.powers = { doll: 2 };
    throwDoll(state);
    expect(state.doll!.size).toBeGreaterThan(1);
    expect(state.doll!.standTicks).toBeGreaterThan(BARK_DOLL.standSeconds * TICKS_PER_SECOND);
  });

  test("catches the enemy shots that touch it, also a splinter of a cuckoo wasp, but not the honey of a hazard", () => {
    const state = withDoll();
    throwDoll(state);
    const { x, y } = state.doll!;
    const drop = { x, y, prevX: x, prevY: y, speedX: 0, speedY: 0, radius: 8 };
    state.drops = [
      drop,
      { ...drop, look: "shard" },
      { ...drop, look: "honey" },
      { ...drop, x: x + 300, prevX: x + 300 },
    ];
    step(state, NO_INPUT);
    expect(state.drops.map(({ look }) => look)).toEqual(["honey", undefined]);
    expect(state.drops[1]!.x).toBeCloseTo(x + 300, -1);
  });

  test("is the aim of the enemies while it stands, but not of a boss", () => {
    const state = withDoll();
    const ant = state.enemies[0]!;
    expect(aimPointOf(state, ant)).toBe(state.player);
    throwDoll(state);
    expect(aimPointOf(state, ant)).toBe(state.doll);
    expect(aimPointOf(state, null)).toBe(state.doll);
    const boss = createState(1, BOSS_WAVES.seedcracker);
    boss.doll = { x: 0, y: 0, age: 0, standTicks: 100, size: 1 };
    expect(aimPointOf(boss, boss.enemies[0]!)).toBe(boss.player);
  });

  test("draws the dive of a kamikaze ant: it flies at the doll, not at Seven", () => {
    const state = createState(1, WAVES.kamikazes);
    state.player.immortal = true;
    state.player.special = "doll";
    state.attacks.kamikaze.ticks = Infinity;
    const ants = () =>
      state.enemies.filter((enemy): enemy is Kamikaze => enemy.kind === "kamikaze");
    runUntil(state, () => ants().every((one) => one.state === "formation"), 20);
    state.player.x = 300;
    throwDoll(state);
    state.player.x = -300;
    state.attacks.kamikaze.ticks = 1;
    startKamikazeAttacks(state, ants());
    state.attacks.kamikaze.ticks = Infinity;
    const ant = ants().find((one) => one.state === "swelling")!;
    runUntil(state, () => ant.state === "diving", 2);
    const doll = state.doll!;
    expect(Math.atan2(ant.speedY, ant.speedX)).toBeCloseTo(
      Math.atan2(doll.y - ant.y, doll.x - ant.x),
      1,
    );
  });
});
