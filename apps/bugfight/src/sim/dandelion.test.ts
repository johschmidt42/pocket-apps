import { describe, expect, test } from "vitest";
import { ANT, BEETLE, EARWIG } from "../content/enemies.ts";
import { CLOCK } from "../content/tuning.ts";
import { DANDELION, dandelionOf } from "../content/weapons.ts";
import { FIRST_WAVE, WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { createState, type Fluff, type GameState } from "./state.ts";
import { fluffHits } from "./hits.ts";
import { step } from "./step.ts";

const BLOW: Input = { ...NO_INPUT, fire: true };

/** The player chose the "Pusteblume". Nothing can hurt Seven. */
function withDandelion(state: GameState): GameState {
  state.player.primary = "dandelion";
  state.player.weapon = "dandelion";
  state.player.immortal = true;
  return state;
}

/** A game with one ant that stays at its place and never spits, far over Seven. */
function oneAnt(hitPoints: number = ANT.hitPoints): GameState {
  const state = withDandelion(
    createState(1, { ...FIRST_WAVE, columns: 1, rows: 1, swayDistance: 0 }),
  );
  const ant = state.enemies[0]!;
  ant.state = "formation";
  ant.hitPoints = hitPoints;
  state.seed = 0;
  step(state, NO_INPUT);
  return state;
}

function run(state: GameState, seconds: number, input: Input): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < Math.round(seconds * TICKS_PER_SECOND); tick++) {
    events.push(...step(state, input));
  }
  return events;
}

/** A seed at this place with this speed, that lives long. */
function fluffAt(x: number, y: number, speedX: number, speedY: number): Fluff {
  return {
    x,
    y,
    prevX: x,
    prevY: y,
    speedX,
    speedY,
    age: 0,
    life: 10_000,
    damage: 4,
    turnRate: DANDELION.turnRate,
    target: null,
    look: 0.3,
  };
}

describe("the dandelion", () => {
  test("blows a fan of seeds from the clock, a few times per second, and the clock gets balder", () => {
    const state = oneAnt();
    const events = run(state, 1, BLOW);
    const puffs = events.filter((event) => event.type === "fluff-blown").length;
    expect(puffs).toBe(DANDELION.magazine.usesPerSecond);
    expect(state.player.gauges.dandelion.rounds).toBe(
      DANDELION.magazine.rounds - puffs * dandelionOf(1).count,
    );
    // The seeds of one puff start at the clock and fly out in a fan.
    const fresh = withDandelion(createState());
    step(fresh, BLOW);
    expect(fresh.fluffs).toHaveLength(dandelionOf(1).count);
    expect(fresh.fluffs[0]!.y).toBeCloseTo(fresh.player.y + CLOCK.y, 0);
    const sideways = fresh.fluffs.map((fluff) => fluff.speedX);
    expect(Math.min(...sideways)).toBeLessThan(0);
    expect(Math.max(...sideways)).toBeGreaterThan(0);
  });

  test("locks the weapon when the clock is bald, until it has grown back", () => {
    const state = oneAnt(100_000);
    const events = run(state, 4, BLOW);
    expect(events.filter((event) => event.type === "clock-empty")).toHaveLength(1);
    expect(state.player.gauges.dandelion.locked).toBe(true);
    // Locked: no puff. The clock grows back in its time.
    const locked = run(state, DANDELION.magazine.refillSeconds / 2, BLOW);
    expect(locked.some((event) => event.type === "fluff-blown")).toBe(false);
    run(state, DANDELION.magazine.refillSeconds / 2 + 0.1, BLOW);
    expect(state.player.gauges.dandelion.locked).toBe(false);
  });

  test("grows back after a short wait without puffs, while Seven carries the gas too", () => {
    const state = oneAnt(100_000);
    run(state, 0.4, BLOW);
    const left = state.player.gauges.dandelion.rounds;
    run(state, DANDELION.magazine.refillDelaySeconds, { ...NO_INPUT, weapon: "spray" });
    run(state, 1, NO_INPUT);
    expect(state.player.gauges.dandelion.rounds).toBeGreaterThan(left);
    run(state, 3, NO_INPUT);
    expect(state.player.gauges.dandelion.rounds).toBe(DANDELION.magazine.rounds);
  });

  test("its seeds seek the nearest enemy in front of them, turn to it on a curve, and kill an ant", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    // Seven is far to the side of the ant: the seeds must curve to it.
    state.player.x = ant.x + 150;
    const events = run(state, 0.35, BLOW);
    expect(state.fluffs.some((fluff) => fluff.target === ant.id)).toBe(true);
    const hits = run(state, 4, NO_INPUT);
    expect([...events, ...hits].some((event) => event.type === "fluff-hit")).toBe(true);
    expect(state.enemies).toHaveLength(0);
  });

  test("a seed with no target slows down to a drift, flutters, and goes away at the end of its life", () => {
    const state = withDandelion(createState(1, { ...FIRST_WAVE, rows: 0 }));
    state.enemies = [];
    state.over = "won";
    state.fluffs.push({ ...fluffAt(0, 0, 0, DANDELION.blowSpeed), life: TICKS_PER_SECOND });
    run(state, 0.5, NO_INPUT);
    const fluff = state.fluffs[0]!;
    expect(fluff.target).toBeNull();
    expect(Math.hypot(fluff.speedX, fluff.speedY)).toBeLessThan(DANDELION.blowSpeed / 2);
    run(state, 0.6, NO_INPUT);
    expect(state.fluffs).toHaveLength(0);
  });

  test("a seed out of the field is gone, and a seed does not seek an enemy behind it", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    state.fluffs.push(fluffAt(FIELD.width / 2 + 100, 0, 100, 0));
    // A seed over the ant that flies up: the ant is behind it.
    state.fluffs.push(fluffAt(ant.x, ant.y + 100, 0, 300));
    step(state, NO_INPUT);
    expect(state.fluffs).toHaveLength(1);
    expect(state.fluffs[0]!.target).toBeNull();
  });

  test("a seed loses its target when the target goes behind it: it makes no U-turn", () => {
    const state = oneAnt();
    const ant = state.enemies[0]!;
    // A seed under the ant that flies up: the ant is in front of it.
    state.fluffs.push(fluffAt(ant.x, ant.y - 200, 0, 300));
    step(state, NO_INPUT);
    const fluff = state.fluffs[0]!;
    expect(fluff.target).toBe(ant.id);
    // The ant is suddenly under the seed.
    ant.x = fluff.x;
    ant.y = fluff.y - 150;
    step(state, NO_INPUT);
    expect(fluff.target).toBeNull();
    expect(fluff.speedY).toBeGreaterThan(0);
  });

  test("is soft against armor: the covers of an earwig and the plates of a beetle take most of a seed", () => {
    const earwigs = withDandelion(createState(1, WAVES.earwigs));
    const earwig = earwigs.enemies[0]!;
    while (earwig.state !== "clinging") step(earwigs, NO_INPUT);
    earwig.hitPoints = 100;
    earwigs.fluffs.push(fluffAt(earwig.x, earwig.y, 0, 0));
    step(earwigs, NO_INPUT);
    expect(100 - earwig.hitPoints).toBeCloseTo(4 * EARWIG.armorFactor, 5);

    const beetles = withDandelion(createState(1, WAVES.beetles));
    const beetle = beetles.enemies[0]!;
    beetle.state = "hovering";
    beetle.x = 0;
    beetle.y = 200;
    beetles.fluffs.push(fluffAt(0, 200, 0, 0));
    if (beetle.kind !== "beetle") throw new Error("The wave starts with a beetle.");
    const before = beetle.armor;
    // Only the hit: in a full step, the beetle would first fly to its place.
    fluffHits(beetles, []);
    expect(before - beetle.armor).toBeCloseTo(4 * DANDELION.plateShare, 5);
    expect(BEETLE.plates).toBeGreaterThan(0);
  });

  test("gets more seeds per puff at the levels 4, 7 and 10, and stronger seeds at each level", () => {
    expect(dandelionOf(1).count).toBe(3);
    expect(dandelionOf(4).count).toBe(4);
    expect(dandelionOf(10).count).toBe(6);
    expect(dandelionOf(2).damage).toBeGreaterThan(dandelionOf(1).damage);
    expect(dandelionOf(10).turnRate).toBeGreaterThan(dandelionOf(1).turnRate);
  });
});
