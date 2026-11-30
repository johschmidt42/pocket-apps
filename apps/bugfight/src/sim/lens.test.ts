import { describe, expect, test } from "vitest";
import { ANT, EARWIG } from "../content/enemies.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import { BURNING_GLASS, lensOf } from "../content/weapons.ts";
import { FIRST_ANTS, WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

const BURN: Input = { ...NO_INPUT, fire: true };

/** The player chose the burning glass as the primary weapon. */
function withLens(state: GameState): GameState {
  state.player.primary = "lens";
  state.player.weapon = "lens";
  return state;
}

/** A game with one ant that stays at its place, never spits, and has many hit points. Seven is under it. */
function oneAnt(hitPoints = 1000): GameState {
  const state = withLens(
    createState(1, { ants: { ...FIRST_ANTS, columns: 1, rows: 1, swayDistance: 0 } }),
  );
  const ant = state.enemies[0]!;
  ant.state = "formation";
  ant.hitPoints = hitPoints;
  // A random number is never this small: the ant does not spit.
  state.seed = 0;
  // In the first tick, the ant goes to its place in the formation.
  step(state, NO_INPUT);
  state.player.x = ant.x;
  return state;
}

function run(state: GameState, seconds: number, input: Input): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, input));
  }
  return events;
}

describe("the burning glass", () => {
  test("is a primary weapon: the key 1 gives it, when the player chose it", () => {
    const state = withLens(createState());
    state.player.weapon = "spray";
    step(state, { ...NO_INPUT, weapon: "primary" });
    expect(state.player.weapon).toBe("lens");
  });

  test("makes a beam straight up from the lens to the first enemy in its line", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    step(state, BURN);
    const beam = state.beam!;
    expect(beam.x).toBe(state.player.x);
    expect(beam.fromY).toBe(state.player.y + MUZZLE_Y);
    expect(beam.target).toBe(ant.id);
    // The beam stops at the near edge of the body, under its center.
    expect(beam.toY).toBeLessThan(ant.y);
    expect(beam.toY).toBeGreaterThan(ant.y - ANT.radius);

    // Without fire, there is no beam.
    step(state, NO_INPUT);
    expect(state.beam).toBeNull();
  });

  test("goes to the top of the field when no enemy is in its line", () => {
    const state = oneAnt();
    state.player.x = state.enemies[0]!.x + 300;
    step(state, BURN);
    expect(state.beam!.target).toBeNull();
    expect(state.beam!.toY).toBeGreaterThan(FIELD.height / 2);
  });

  test("does not burn an enemy under the lens or an enemy that waits out of the field", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    state.player.y = ant.y + 200;
    step(state, BURN);
    expect(state.beam!.target).toBeNull();

    const waiting = oneAnt();
    waiting.enemies[0]!.state = "waiting";
    step(waiting, BURN);
    expect(waiting.beam!.target).toBeNull();
  });

  test("gets hotter while it stays on one enemy, and starts cool on a new one", () => {
    const state = oneAnt();
    step(state, BURN);
    expect(state.beam!.focus).toBe(0);
    run(state, BURNING_GLASS.focusSeconds / 2, BURN);
    expect(state.beam!.focus).toBeCloseTo(0.5, 1);
    run(state, BURNING_GLASS.focusSeconds, BURN);
    expect(state.beam!.focus).toBe(1);

    // Away from the ant, the beam has no target and no focus.
    state.player.x += 300;
    step(state, BURN);
    expect(state.beam!.focus).toBe(0);
  });

  test("burns more with more focus", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    run(state, 0.2, BURN);
    const cool = 1000 - ant.hitPoints;
    // Full focus, then the same time again.
    run(state, BURNING_GLASS.focusSeconds, BURN);
    const before = ant.hitPoints;
    run(state, 0.2, BURN);
    expect(before - ant.hitPoints).toBeGreaterThan(cool * 2);
    // At full focus, the damage per second is the damage of the level.
    const second = ant.hitPoints;
    run(state, 1, BURN);
    expect(second - ant.hitPoints).toBeCloseTo(lensOf(1).damage, 0);
  });

  test("kills an ant in about half a second, and the enemy drops out of the state", () => {
    const state = oneAnt(ANT.hitPoints);
    const events = run(state, 0.6, BURN);
    expect(state.enemies).toHaveLength(0);
    expect(events.some((event) => event.type === "enemy-died")).toBe(true);
  });

  test("burns the closed wing covers of an earwig less, as a stone", () => {
    const state = withLens(createState(1, WAVES.earwigs));
    state.player.immortal = true;
    const earwig = state.enemies[0]!;
    while (earwig.state !== "clinging") step(state, NO_INPUT);
    earwig.hitPoints = 1000;
    state.player.x = earwig.x;
    state.player.y = earwig.y - 300;
    run(state, 0.5, BURN);
    expect(earwig.state).toBe("clinging");
    // Half a second at a growing focus: less than the full damage of half a second, cut by the armor.
    const damage = 1000 - earwig.hitPoints;
    expect(damage).toBeGreaterThan(0);
    expect(damage).toBeLessThan(lensOf(1).damage * 0.5 * EARWIG.armorFactor);
  });

  test("heats the lens while it burns; a full lens locks the weapon until it is cool", () => {
    const state = oneAnt();
    const events = run(state, BURNING_GLASS.heatSeconds + 0.05, BURN);
    expect(events.filter((event) => event.type === "lens-hot")).toHaveLength(1);
    expect(state.player.gauges.lens.locked).toBe(true);
    expect(state.player.gauges.lens.active).toBe(false);
    expect(state.beam).toBeNull();

    // Locked: the fire does nothing, and the lens cools.
    run(state, BURNING_GLASS.coolSeconds / 2, BURN);
    expect(state.player.gauges.lens.locked).toBe(true);
    expect(state.player.gauges.lens.heat).toBeLessThan(0.6);
    run(state, BURNING_GLASS.coolSeconds / 2 + 0.05, BURN);
    expect(state.player.gauges.lens.locked).toBe(false);
    expect(state.player.gauges.lens.active).toBe(true);
  });

  test("cools while Seven carries another weapon", () => {
    const state = oneAnt();
    run(state, 1, BURN);
    const hot = state.player.gauges.lens.heat;
    run(state, 0.5, { ...BURN, weapon: "spray" });
    expect(state.player.gauges.lens.heat).toBeLessThan(hot);
    expect(state.beam).toBeNull();
  });

  test("makes no beam after Seven died", () => {
    const state = oneAnt();
    state.over = "lost";
    step(state, BURN);
    expect(state.beam).toBeNull();
  });

  test("is stronger, wider and faster to focus at a higher level", () => {
    const low = lensOf(1);
    const high = lensOf(10);
    expect(high.damage).toBeGreaterThan(low.damage);
    expect(high.halfWidth).toBeGreaterThan(low.halfWidth);
    expect(high.focusSeconds).toBeLessThan(low.focusSeconds);
  });
});
