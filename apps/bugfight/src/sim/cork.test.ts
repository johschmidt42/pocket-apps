import { describe, expect, it } from "vitest";
import { CELLAR_LAMPS } from "../content/lamps.ts";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { NO_UPGRADES } from "../content/upgrades.ts";

/** Ants that stand at these places and hold very much, and Seven with the champagne cork under them. */
function game(places: readonly (readonly [number, number])[]): GameState {
  const state = createState(1, {
    ants: { ...FIRST_ANTS, columns: Math.max(places.length, 1), rows: 1, swayDistance: 0 },
  });
  state.enemies.length = places.length;
  for (const [index, ant] of state.enemies.entries()) {
    const [x, y] = places[index]!;
    Object.assign(ant, { state: "formation", x, y, homeX: x, homeY: y, hitPoints: 10_000 });
  }
  Object.assign(state.player, { special: "cork", x: 0 });
  return state;
}

/** Fires the cork and runs until it burst. The ants stay at their places. Returns all events and the seconds. */
function flight(state: GameState) {
  const places = state.enemies.map(({ x, y }) => ({ x, y }));
  const events: SimEvent[] = [...step(state, { ...NO_INPUT, special: true })];
  let ticks = 0;
  while (state.specials.length > 0 && ticks < 10 * TICKS_PER_SECOND) {
    events.push(...step(state, NO_INPUT));
    ticks += 1;
    for (const [index, ant] of state.enemies.entries())
      Object.assign(ant, places[index], { homeX: places[index]!.x, homeY: places[index]!.y });
    for (const { x, y } of state.specials) {
      expect(Math.abs(x)).toBeLessThanOrEqual(FIELD.width / 2);
      expect(Math.abs(y)).toBeLessThanOrEqual(FIELD.height / 2);
    }
  }
  const bounces = events.flatMap((event) => (event.type === "cork-bounce" ? [event.hit] : []));
  return {
    events,
    seconds: ticks / TICKS_PER_SECOND,
    hits: bounces.filter(Boolean).length,
    bounces,
  };
}

const lost = (state: GameState) => state.enemies.map(({ hitPoints }) => 10_000 - hitPoints);

describe("the champagne cork", () => {
  it("bounces from one enemy to the next one, up to its number of hits, and bursts then", () => {
    const state = game([
      [0, 200],
      [300, 200],
      [150, -50],
    ]);
    const { hits, events } = flight(state);
    expect(hits).toBe(CHAMPAGNE_CORK.bounces);
    expect(events).toContainEqual(expect.objectContaining({ type: "cork-burst" }));
    // Each of them got some of the hits: the cork does not hit the same one two times in a row.
    for (const damage of lost(state)) expect(damage).toBeGreaterThan(CHAMPAGNE_CORK.damage);
    expect(lost(state).reduce((sum, damage) => sum + damage, 0)).toBeGreaterThanOrEqual(
      CHAMPAGNE_CORK.bounces * CHAMPAGNE_CORK.damage,
    );
  });

  it("comes back to a single enemy from the edges of the field", () => {
    const state = game([[0, 100]]);
    const { bounces } = flight(state);
    expect(bounces.filter(Boolean).length).toBeGreaterThan(2);
    expect(bounces).toContain(false);
    // After each hit comes the bounce off an edge: it never hits the same enemy two times in a row.
    expect(bounces.some((hit, index) => hit && bounces[index - 1] === true)).toBe(false);
  });

  it("without an enemy, it bounces off the edges and bursts at the end of its time", () => {
    const state = game([]);
    const { hits, seconds } = flight(state);
    expect(hits).toBe(0);
    expect(seconds).toBeCloseTo(CHAMPAGNE_CORK.seconds, 1);
  });

  it("hits harder with the special power, and kills what has no hit points left", () => {
    const damage = (blast: number) => {
      const state = game([
        [0, 200],
        [300, 200],
      ]);
      state.player.upgrades = { ...NO_UPGRADES, blast };
      flight(state);
      return lost(state).reduce((sum, one) => sum + one, 0);
    };
    expect(damage(3)).toBeGreaterThan(damage(0) * 1.5);
    const weak = game([[0, 200]]);
    weak.enemies[0]!.hitPoints = 1;
    const { events } = flight(weak);
    expect(weak.enemies).toEqual([]);
    expect(events.map(({ type }) => type)).toContain("enemy-died");
  });

  it("clears the enemy shots at the place of a hit", () => {
    const state = game([[0, 200]]);
    state.drops = [20, 600].map((x) => ({
      ...{ x, y: 205, prevX: x, prevY: 205, speedX: 0, speedY: 0, radius: 6 },
    }));
    step(state, { ...NO_INPUT, special: true });
    // The formation holds the ant at its own height.
    for (const drop of state.drops) drop.y = state.enemies[0]!.y;
    while (state.specials[0]!.cork!.left === CHAMPAGNE_CORK.bounces) step(state, NO_INPUT);
    expect(state.drops.map(({ x }) => x)).toEqual([600]);
  });

  it("makes the lamps of the cellar flare on its way", () => {
    const state = createState(1, { lamps: CELLAR_LAMPS.wine });
    Object.assign(state.player, { special: "cork" });
    step(state, { ...NO_INPUT, special: true });
    const lamp = state.lamps.find(({ y }) => Math.abs(y) < FIELD.height / 2)!;
    expect(lamp.flareTicks).toBe(0);
    Object.assign(state.specials[0]!, { x: lamp.x, y: lamp.y });
    Object.assign(state.specials[0]!.cork!, { speedX: 0 });
    state.specials[0]!.speedY = 0;
    step(state, NO_INPUT);
    expect(lamp.flareTicks).toBeGreaterThan(0);
  });
});
