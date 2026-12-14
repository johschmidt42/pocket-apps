import { describe, expect, test } from "vitest";
import { DIVING_BEETLE } from "../content/ambush.ts";
import { beetleHeight, beetleHit, beetleWarning, isBreathing, isCovered } from "./divingbeetles.ts";
import { ignite, burnEnemies } from "./core-effects.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { FIELD } from "./field.ts";
import { createState, type Divingbeetle, type GameState, type Seed } from "./state.ts";
import { runUntil } from "./testing.ts";

const beetlesOf = (state: GameState): Divingbeetle[] =>
  state.enemies.filter((enemy): enemy is Divingbeetle => enemy.kind === "divingbeetle");

/** A game with one beetle in this state, over the middle of the field. It starts no attack by itself. */
function one(changes: Partial<Divingbeetle>): { state: GameState; beetle: Divingbeetle } {
  const state = createState(1, { divingbeetles: { count: 1 } });
  state.attacks.divingbeetle.ticks = Infinity;
  state.player.immortal = true;
  const [beetle] = beetlesOf(state);
  Object.assign(beetle!, { x: 0, y: 100, stateTicks: 0 }, changes);
  return { state, beetle: beetle! };
}

/** A stone under the beetle. */
function stone(beetle: Divingbeetle): Seed {
  const place = { x: beetle.x, y: beetle.y - 60 };
  return {
    ...place,
    prevX: place.x,
    prevY: place.y,
    speedX: 0,
    speedY: 1700,
    radius: 7,
    damage: 10,
    kind: "stone",
    pierce: 0,
    hit: [],
    finale: false,
  };
}

describe("the diving beetles", () => {
  test("drop out of the air into the water, one after the other, and go down as shades", () => {
    const state = createState(1, { divingbeetles: { count: 4 } });
    state.player.immortal = true;
    state.attacks.divingbeetle.ticks = Infinity;
    const [first, second] = beetlesOf(state);
    runUntil(state, () => first!.state === "plunging");
    expect(beetleHeight(first!)).toBeGreaterThan(0.9);
    expect(second!.state).toBe("waiting");
    const events = runUntil(state, () => first!.state === "hunting");
    expect(events.some(({ type }) => type === "water-splash")).toBe(true);
    runUntil(state, () => first!.depth === 1);
    expect(isReachable(first!)).toBe(false);
    expect(beetleHeight(first!)).toBe(0);
  });

  test("land in the field, all at different places", () => {
    for (const count of [1, 2, 3, 4, 5]) {
      const places = beetlesOf(createState(1, { divingbeetles: { count } })).map(({ toX }) => toX);
      expect(new Set(places).size).toBe(count);
      for (const x of places) expect(Math.abs(x)).toBeLessThan(FIELD.width / 2);
    }
  });

  test("a shade follows Seven, and no stone reaches it", () => {
    const { state, beetle } = one({ state: "hunting", depth: 1, x: -600 });
    state.player.x = 400;
    runUntil(state, () => Math.hypot(beetle.x - 400, beetle.y - state.player.y) < 260, 6);
    state.seeds.push(stone(beetle));
    runUntil(state, () => state.seeds.length === 0, 2);
    expect(beetle.hitPoints).toBe(DIVING_BEETLE.hitPoints);
  });

  test("bubbles come first: it stays at their place, then it leaps out of it with a ring of drops", () => {
    const { state, beetle } = one({ state: "hunting", depth: 1 });
    beetle.y = state.player.y + DIVING_BEETLE.circle;
    state.attacks.divingbeetle.ticks = 0;
    const warned = runUntil(state, () => beetle.state === "bubbling");
    expect(warned.some(({ type }) => type === "beetle-bubbles")).toBe(true);
    const lock = ticksOf(DIVING_BEETLE.bubbleSeconds - DIVING_BEETLE.lockSeconds);
    runUntil(state, () => beetle.stateTicks > lock);
    expect(beetleWarning(beetle)).toBeGreaterThan(0.45);
    const place = { x: beetle.x, y: beetle.y };
    expect(Math.hypot(place.x - state.player.x, place.y - state.player.y)).toBeLessThan(
      DIVING_BEETLE.radius,
    );
    // Seven flies away in the last half second: the place of the leap does not follow him.
    state.player.x += 200;
    const events = runUntil(state, () => beetle.state === "leaping");
    expect(Math.hypot(beetle.x - place.x, beetle.y - place.y)).toBeLessThan(5);
    expect(events.some(({ type }) => type === "beetle-leap")).toBe(true);
    expect(state.drops).toHaveLength(DIVING_BEETLE.ring.drops);
    expect(isReachable(beetle)).toBe(true);
    runUntil(state, () => beetleHeight(beetle) > 0.95);
    expect(simOf("divingbeetle").harmless?.(beetle)).toBe(false);
    runUntil(state, () => beetle.state === "swimming");
    expect(beetle.y).toBeGreaterThan(place.y + 100);
    expect(Math.abs(beetle.x - place.x)).toBeCloseTo(DIVING_BEETLE.leapAside, 0);
    expect(simOf("divingbeetle").harmless?.(beetle)).toBe(true);
  });

  test("near the edge, it leaps to the middle", () => {
    const { state, beetle } = one({ state: "bubbling", x: 700, y: -100, depth: 0.6 });
    beetle.stateTicks = ticksOf(DIVING_BEETLE.bubbleSeconds) - 2;
    runUntil(state, () => beetle.state === "leaping");
    expect(beetle.toX).toBeLessThan(beetle.fromX);
  });

  test("a hit counts fully in the air, a little on its hard back, and double while it breathes", () => {
    const { beetle } = one({ state: "leaping" });
    expect(beetleHit(beetle, 10)).toBe(10);
    beetle.state = "swimming";
    expect(isCovered(beetle)).toBe(true);
    expect(beetleHit(beetle, 10)).toBeCloseTo(10 * DIVING_BEETLE.cover);
    beetle.state = "breathing";
    expect(isBreathing(beetle)).toBe(true);
    expect(beetleHit(beetle, 10)).toBe(10 * DIVING_BEETLE.soft);
  });

  test("a stone on a breathing beetle hurts double, and the figure shows it", () => {
    const { state, beetle } = one({ state: "breathing" });
    state.seeds.push(stone(beetle));
    runUntil(state, () => state.seeds.length === 0, 1);
    expect(beetle.hitPoints).toBe(DIVING_BEETLE.hitPoints - 10 * DIVING_BEETLE.soft);
    expect(beetle.hurtTicks).toBeGreaterThan(0);
  });

  test("after its leaps it has no air left: it comes up over Seven, breathes, and hunts again", () => {
    const { state, beetle } = one({ state: "swimming", air: 0 });
    runUntil(state, () => beetle.state === "rising");
    const events = runUntil(state, () => beetle.state === "breathing");
    expect(events.some(({ type }) => type === "beetle-gasp")).toBe(true);
    expect(beetle.y).toBeGreaterThan(state.player.y + 100);
    expect(isReachable(beetle)).toBe(true);
    runUntil(state, () => beetle.state === "hunting");
    expect(beetle.stateTicks).toBeLessThan(2);
    expect(beetle.air).toBe(DIVING_BEETLE.leaps);
  });

  test("with air left, it goes down again after its swim", () => {
    const { state, beetle } = one({ state: "swimming", air: 1 });
    runUntil(state, () => beetle.state !== "swimming");
    expect(beetle.state).toBe("hunting");
  });

  test("take turns: there is never a long time with nothing to shoot, and never more than two attack", () => {
    const state = createState(1, { divingbeetles: { count: 4 } });
    state.player.immortal = true;
    let hidden = 0;
    let longest = 0;
    let most = 0;
    runUntil(state, () => {
      const inField = beetlesOf(state).filter((beetle) => beetle.state !== "waiting");
      hidden = inField.length > 0 && !inField.some(isReachable) ? hidden + 1 : 0;
      longest = Math.max(longest, hidden);
      const attacking = inField.filter(({ state: now }) => now === "bubbling" || now === "leaping");
      most = Math.max(most, attacking.length);
      return state.tick > ticksOf(28);
    });
    expect(longest).toBeLessThan(ticksOf(4));
    expect(most).toBe(DIVING_BEETLE.mostAttacking);
  });

  test("when all are down for a while, the next one comes up early", () => {
    const { state, beetle } = one({ state: "hunting", depth: 1 });
    runUntil(state, () => beetle.state === "bubbling", DIVING_BEETLE.mostHiddenSeconds + 0.1);
    expect(state.attacks.divingbeetle.ticks).toBeGreaterThan(0);
  });

  test("the water puts out the fire on a beetle that dives", () => {
    const { state, beetle } = one({ state: "swimming" });
    ignite(state, beetle, 10);
    burnEnemies(state, []);
    expect(state.burns).toHaveLength(1);
    beetle.depth = 1;
    burnEnemies(state, []);
    expect(state.burns).toHaveLength(0);
  });

  test("the bot leaves the place of the bubbles, and does not aim at a shade", () => {
    const { botKeep, botIgnores } = simOf("divingbeetle");
    const { beetle } = one({ state: "bubbling", depth: 0.6 });
    expect(botKeep?.(beetle)).toBeGreaterThan(DIVING_BEETLE.circle);
    expect(botIgnores?.(beetle)).toBe(true);
    beetle.state = "leaping";
    expect(botKeep?.(beetle)).toBeGreaterThan(DIVING_BEETLE.radius);
    beetle.state = "breathing";
    expect(botKeep?.(beetle)).toBeNull();
    expect(botIgnores?.(beetle)).toBe(false);
  });
});
