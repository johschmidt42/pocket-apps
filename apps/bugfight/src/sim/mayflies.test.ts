import { describe, expect, test } from "vitest";
import { MAYFLY } from "../content/dancers.ts";
import { WAVES } from "../content/waves.ts";
import { wrap } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import {
  blowSkins,
  burnSkins,
  catchInSkin,
  danceHeight,
  depthOfMayfly,
  fallLine,
  isTired,
  markOfMayfly,
  moveSkins,
  warnOfMayfly,
} from "./mayflies.ts";
import { createState, type GameState, type Mayfly, type MayflySkin } from "./state.ts";
import { runUntil } from "./testing.ts";

const fliesOf = (state: GameState): Mayfly[] =>
  state.enemies.filter((enemy): enemy is Mayfly => enemy.kind === "mayfly");
const is = (state: GameState, name: Mayfly["state"]) =>
  fliesOf(state).some((fly) => fly.state === name);

function game(seed = 1): GameState {
  const state = createState(seed, WAVES.mayflies);
  state.player.immortal = true;
  return state;
}

const skinAt = (x: number, y: number, age = 60): MayflySkin => ({
  x,
  y,
  prevX: x,
  prevY: y,
  startX: x,
  age,
  look: 0.5,
});

describe("the dance", () => {
  test("goes steeply up and slowly down", () => {
    expect(danceHeight(0)).toBeCloseTo(0);
    expect(danceHeight(MAYFLY.dance.up)).toBeCloseTo(1);
    expect(danceHeight(1.999)).toBeCloseTo(0);
    // Halfway up takes less than half the time of halfway down.
    expect(danceHeight(MAYFLY.dance.up / 2)).toBeCloseTo(0.5);
    expect(danceHeight((1 + MAYFLY.dance.up) / 2)).toBeCloseTo(0.5);
  });

  test("the swarm rises out of the water column by column, with rings that show the place", () => {
    const state = game();
    const events = runUntil(state, () => is(state, "dancing"), 4);
    expect(events.filter(({ type }) => type === "water-ring").length).toBeGreaterThan(5);
    const columns = new Set(
      fliesOf(state)
        .filter(({ state: s }) => s === "dancing")
        .map((f) => f.column),
    );
    expect([...columns]).toEqual([0]);
    expect(fliesOf(state).some((fly) => depthOfMayfly(fly) === 1)).toBe(true);
    runUntil(
      state,
      () => fliesOf(state).every((fly) => depthOfMayfly(fly) === 0 && fly.state !== "waiting"),
      6,
    );
    expect(new Set(fliesOf(state).map(({ column }) => column)).size).toBe(6);
  });
});

describe("the skin", () => {
  test("the first hit takes only the skin, the second one hits the mayfly", () => {
    const state = game();
    runUntil(state, () => is(state, "dancing"), 4);
    const fly = fliesOf(state).find((one) => one.state === "dancing")!;
    const events: SimEvent[] = [];
    expect(hurt(state, fly, 999, events)).toBe(false);
    expect(fly).toMatchObject({ bright: true, state: "moulting", hitPoints: MAYFLY.hitPoints });
    expect(state.attacks.mayfly.skins).toHaveLength(1);
    expect(events).toMatchObject([{ type: "mayfly-moult" }]);
    // While it leaps out of its skin, no weapon reaches it.
    expect(simOf("mayfly").hidden?.(fly)).toBe(true);
    const y = fly.y;
    runUntil(state, () => fly.state === "dancing", 1);
    expect(fly.y).toBeGreaterThan(y);
    hurt(state, fly, 999, events);
    expect(fly.hitPoints).toBeLessThanOrEqual(0);
  });

  test("a skin sinks, catches one stone, and tears", () => {
    const state = game();
    const { mayfly } = state.attacks;
    mayfly.skins = [skinAt(0, 0), skinAt(10, 0)];
    moveSkins(state, []);
    expect(mayfly.skins[0]!.y).toBeLessThan(0);
    const events: SimEvent[] = [];
    expect(catchInSkin(state, { x: 300, y: 0, radius: 6 }, events)).toBe(false);
    expect(catchInSkin(state, { x: 4, y: 0, radius: 6 }, events)).toBe(true);
    expect(mayfly.skins).toHaveLength(1);
    expect(events).toMatchObject([{ type: "skin-tear" }]);
  });

  test("a burst tears all skins in its circle, the gas and the beam too", () => {
    const state = game();
    const { mayfly } = state.attacks;
    const events: SimEvent[] = [];
    mayfly.skins = [skinAt(0, 0), skinAt(40, 0), skinAt(400, 0)];
    blowSkins(state, { x: 0, y: 0, radius: 60 }, events);
    expect(mayfly.skins).toHaveLength(1);
    mayfly.skins = [skinAt(0, 0), skinAt(5, 90), skinAt(0, -200), skinAt(90, 0)];
    burnSkins(state, { x: 0, fromY: -100, toY: 450, halfWidth: 8 }, events);
    expect(mayfly.skins.map(({ startX, y }) => [startX, y])).toEqual([
      [0, -200],
      [90, 0],
    ]);
    state.puffs = [{ x: 90, y: 0, radius: 30 } as never];
    moveSkins(state, events);
    expect(mayfly.skins).toHaveLength(1);
    expect(events.filter(({ type }) => type === "skin-tear")).toHaveLength(5);
  });

  test("a skin melts after its time, and soon when no mayfly is left", () => {
    const state = game();
    const { mayfly } = state.attacks;
    mayfly.skins = [skinAt(0, 0, ticksOf(MAYFLY.skin.seconds) - 1), skinAt(0, 0, 10)];
    moveSkins(state, []);
    expect(mayfly.skins).toHaveLength(1);
    state.enemies = [];
    moveSkins(state, []);
    expect(mayfly.skins[0]!.age).toBeGreaterThan(ticksOf(MAYFLY.skin.seconds - 1.1));
  });
});

describe("the fall", () => {
  test("a mark shows at the place of Seven before it falls, then it lies on the water and does no harm", () => {
    const state = game();
    runUntil(state, () => is(state, "hanging"), 6);
    const fly = fliesOf(state).find((one) => one.state === "hanging")!;
    expect(warnOfMayfly(fly)).toBeLessThan(0.1);
    expect(fallLine(fly)).toBeNull();
    const marks = fliesOf(state).flatMap((one) => markOfMayfly(one) ?? []);
    expect(marks.length).toBeGreaterThan(1);
    expect(Math.min(...marks.map(({ x }) => Math.abs(x - state.player.x)))).toBeLessThan(1);
    const start = state.tick;
    runUntil(state, () => fly.state === "falling", 2);
    expect(state.tick - start).toBeGreaterThanOrEqual(ticksOf(MAYFLY.fall.warnSeconds) - 1);
    expect(fallLine(fly)).toMatchObject({ aimY: -1, x: fly.markX });
    expect(warnOfMayfly(fly)).toBe(1);
    runUntil(state, () => fly.state === "resting", 2);
    expect(isTired(fly)).toBe(true);
    expect(markOfMayfly(fly)).toBeNull();
    runUntil(state, () => fly.state === "dancing", 4);
    expect(isTired(fly)).toBe(false);
  });

  test("two marks never lie on one place, also at the side of the field", () => {
    const state = game();
    state.player.x = -790;
    runUntil(state, () => is(state, "hanging"), 6);
    const marks = fliesOf(state).flatMap((one) => markOfMayfly(one)?.x ?? []);
    expect(new Set(marks).size).toBe(marks.length);
    const sorted = marks.toSorted((a, b) => a - b);
    for (const [index, x] of sorted.entries())
      expect(x - (sorted[index - 1] ?? -Infinity)).toBeGreaterThan(100);
  });
});

describe("the ball of light", () => {
  test("the last ones drop their skins, wind together, and send rings of sparks with a gap", () => {
    const state = game();
    runUntil(
      state,
      () => fliesOf(state).every(({ state: s }) => s !== "waiting" && s !== "rising"),
      8,
    );
    state.enemies.splice(MAYFLY.ball.from);
    const events = runUntil(state, () => is(state, "gathering"), 5);
    expect(events.some(({ type }) => type === "mayfly-gather")).toBe(true);
    expect(fliesOf(state).every(({ bright }) => bright)).toBe(true);
    expect(state.attacks.mayfly.skins.length).toBeGreaterThan(0);
    state.drops = [];
    runUntil(state, () => state.drops.length > 0, 4);
    expect(state.drops).toHaveLength(MAYFLY.ball.drops);
    // The ball is round and near its middle.
    const { ball } = state.attacks.mayfly;
    for (const fly of fliesOf(state))
      expect(Math.hypot(fly.x - ball!.x, fly.y - ball!.y)).toBeLessThan(MAYFLY.ball.radius + 30);
  });

  test("a swarm in silk does not end in a ball of light: it goes on when the silk tears", () => {
    const state = game();
    const isBack = ({ state: now }: Mayfly) => now !== "waiting" && now !== "rising";
    runUntil(state, () => fliesOf(state).every(isBack), 8);
    const flies = fliesOf(state);
    for (const fly of flies.slice(4)) wrap(state, fly);
    const events = runUntil(state, () => state.cocoons.length === 0, 8);
    expect(events.some(({ type }) => type === "mayfly-gather")).toBe(false);
    runUntil(state, () => is(state, "falling"), 8);
    expect(is(state, "falling")).toBe(true);
  });

  test("the ball of light is gone with its last mayfly", () => {
    const state = game();
    const [inBall, other] = fliesOf(state);
    state.enemies = [inBall!, other!];
    inBall!.state = "gathering";
    state.attacks.mayfly.ball = { x: 0, y: MAYFLY.ball.height };
    state.enemies.shift();
    runUntil(state, () => state.attacks.mayfly.ball === null, 1);
    expect(state.attacks.mayfly.ball).toBeNull();
  });

  test("the attacks stop after the end of the game", () => {
    const state = game();
    runUntil(state, () => is(state, "dancing"), 4);
    Object.assign(state, { over: "lost" });
    runUntil(state, () => state.tick > 900, 9);
    expect(is(state, "hanging")).toBe(false);
  });
});
