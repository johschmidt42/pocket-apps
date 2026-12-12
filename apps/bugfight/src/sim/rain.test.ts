import { describe, expect, test } from "vitest";
import { CAMPAIGN_LEVELS, wavesOfLevel } from "../content/campaign.ts";
import { PLAYER } from "../content/tuning.ts";
import { RAIN, RAINDROP } from "../content/enemies.ts";
import { createBot } from "./bot.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { bigDropSeconds, cloudsOf, dropChance, isRaining, rainPart, rainSoundOf } from "./rain.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A game of a shower of rain of this length. Seven cannot lose a spot. */
function rainGame(seconds = 20): GameState {
  const state = createState(1, { rain: { seconds } });
  state.player.immortal = true;
  return state;
}

/** The new drops in a time: the small drops (they are water) and the big drops (enemies). */
function countNewDrops(state: GameState, seconds: number): { small: number; big: number } {
  let small = 0;
  let big = 0;
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++) {
    const smallBefore = new Set(state.drops);
    const bigBefore = new Set(state.enemies.map((enemy) => enemy.id));
    step(state, NO_INPUT);
    small += state.drops.filter((drop) => !smallBefore.has(drop)).length;
    big += state.enemies.filter((enemy) => !bigBefore.has(enemy.id)).length;
  }
  return { small, big };
}

describe("the shower of rain", () => {
  test("no drop falls in the calm start, while the hint shows", () => {
    const state = rainGame();
    expect(lessonHint(state)).toBe("rain");
    const drops = countNewDrops(state, RAIN.calmSeconds - 0.1);
    expect(drops).toEqual({ small: 0, big: 0 });
    runUntil(state, () => lessonHint(state) === null, RAIN.hintSeconds);
  });

  test("small and big drops fall from the top edge, and the rain gets denser", () => {
    const state = rainGame(40);
    runUntil(state, () => state.tick >= RAIN.calmSeconds * TICKS_PER_SECOND, RAIN.calmSeconds + 1);
    const early = countNewDrops(state, 8);
    expect(early.big).toBeGreaterThan(0);
    for (const drop of state.drops) {
      expect(drop.look).toBe("water");
      expect(drop.speedY).toBeLessThan(0);
    }
    for (const drop of state.enemies) expect(drop.kind).toBe("raindrop");
    runUntil(state, () => state.tick >= 27 * TICKS_PER_SECOND, 30);
    const late = countNewDrops(state, 8);
    expect(late.small).toBeGreaterThan(early.small * 1.5);
  });

  test("the same number of big drops falls in each shower, at the end more often than at the start", () => {
    const group = { seconds: 35 };
    const times = bigDropSeconds(group);
    const gaps = times.slice(1).map((at, index) => at - (times[index] ?? 0));
    expect(gaps[0]).toBeGreaterThan(gaps.at(-1)! * 1.5);
    expect(times[0]).toBeGreaterThan(RAIN.calmSeconds);
    for (const seed of [1, 2, 3]) {
      const state = createState(seed, { rain: group });
      state.player.immortal = true;
      expect(countNewDrops(state, 35).big).toBe(RAIN.bigDrops);
    }
  });

  test("in the second half of the rain, 15 % more small drops fall", () => {
    const group = { seconds: 20 };
    const state = createState(1, { rain: group });
    const at = (seconds: number) => {
      state.tick = Math.round(seconds * TICKS_PER_SECOND);
      return dropChance(state, group, { start: 0.2, end: 0.2 });
    };
    expect(at(10) / at(9.99)).toBeCloseTo(RAIN.secondHalf, 5);
    expect(RAIN.secondHalf).toBe(1.15);
  });

  test("a big drop under the bottom edge is gone without a splash", () => {
    const state = rainGame();
    runUntil(state, () => state.enemies.length > 0, 10);
    const [drop] = state.enemies;
    drop!.y = -FIELD.height / 2 - RAINDROP.radius + 1;
    const events = runUntil(state, () => !state.enemies.includes(drop!), 1);
    expect(events.filter((event) => event.type === "enemy-died")).toHaveLength(0);
  });

  test("a burst big drop always drops its pollen, and no drop in a bubble", () => {
    const state = createState(1, { rain: { seconds: 20 } }, { drops: 1 });
    state.player.immortal = true;
    runUntil(state, () => state.enemies.length > 0, 10);
    const [target] = state.enemies;
    if (target?.kind !== "raindrop") throw new Error("No raindrop.");
    target.hitPoints = 1;
    target.x = state.player.x;
    target.startX = state.player.x;
    target.y = state.player.y + 200;
    for (let tick = 0; tick < 2 * TICKS_PER_SECOND && state.enemies.includes(target); tick++) {
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(state.enemies).not.toContain(target);
    const pollen = state.loot.filter((piece) => piece.kind === "pollen");
    expect(pollen.map((piece) => piece.grains)).toContain(RAINDROP.pollen);
    expect(state.loot.some((piece) => piece.kind === "drop")).toBe(false);
  });

  test("the level is won when the sun is out after the rain, not before; the way to the goal counts the time", () => {
    const state = rainGame(12);
    const total = 12 + RAIN.clearSeconds;
    runUntil(state, () => state.tick >= (total / 2) * TICKS_PER_SECOND, 10);
    expect(rainPart(state)).toBeCloseTo(0.5, 2);
    expect(roundProgress(state)).toBeCloseTo(0.5, 2);
    // No drop in the field now: the level still waits for the rain and the sun.
    state.enemies = [];
    const events = runUntil(state, () => state.over !== null, 10);
    expect(isRaining(state)).toBe(false);
    expect(state.over).toBe("won");
    expect(state.tick / TICKS_PER_SECOND).toBeCloseTo(total, 1);
    expect(events).toContainEqual({ type: "wave-cleared" });
    expect(roundProgress(state)).toBe(1);
  });

  test("the last big drop leaves the field when the rain stops: the level ends on time", () => {
    const state = rainGame(30);
    runUntil(state, () => !isRaining(state), 31);
    expect(state.enemies).toEqual([]);
    runUntil(state, () => state.over !== null, 40);
    expect(state.tick / TICKS_PER_SECOND).toBeLessThan(30 + RAIN.clearSeconds + 0.1);
  });

  test("the clouds come first, then the sound of the rain, then the drops; after the rain, the sun comes out", () => {
    const state = rainGame(20);
    expect(cloudsOf(state)).toBe(0);
    expect(rainSoundOf(state)).toBe(0);
    runUntil(state, () => state.tick >= RAIN.soundFrom * TICKS_PER_SECOND, 5);
    // The garden is half dark, and the rain is not yet to hear.
    expect(cloudsOf(state)).toBeCloseTo(RAIN.soundFrom / RAIN.darkSeconds, 2);
    expect(rainSoundOf(state)).toBe(0);
    runUntil(state, () => state.tick >= RAIN.calmSeconds * TICKS_PER_SECOND, 5);
    expect(cloudsOf(state)).toBe(1);
    expect(rainSoundOf(state)).toBe(1);
    expect(state.drops).toEqual([]);
    runUntil(state, () => state.tick >= (20 + RAIN.clearSeconds / 2) * TICKS_PER_SECOND, 20);
    expect(cloudsOf(state)).toBeCloseTo(0.5, 2);
    expect(rainSoundOf(state)).toBeCloseTo(0.5, 2);
    expect(cloudsOf(createState())).toBe(0);
    expect(rainSoundOf(createState())).toBe(0);
  });

  test("a lightning flashes from time to time while it rains, but not near the end of the rain", () => {
    const state = rainGame(35);
    const ticks: number[] = [];
    while (state.over === null) {
      const events = step(state, NO_INPUT);
      if (events.some((event) => event.type === "lightning")) ticks.push(state.tick);
    }
    const seconds = ticks.map((tick) => tick / TICKS_PER_SECOND);
    expect(seconds.length).toBeGreaterThanOrEqual(3);
    expect(seconds[0]).toBeCloseTo(RAIN.lightning.firstSeconds, 1);
    expect(Math.max(...seconds)).toBeLessThan(35 - RAIN.lightning.lastSeconds);
    const gaps = seconds.slice(1).map((at, index) => at - (seconds[index] ?? 0));
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(RAIN.lightning.min - 0.01);
  });

  test("a small drop costs Seven a spot", () => {
    const state = rainGame();
    state.player.immortal = false;
    runUntil(state, () => state.drops.length > 0, 10);
    const [drop] = state.drops;
    drop!.x = state.player.x;
    drop!.y = state.player.y + 5;
    step(state, NO_INPUT);
    expect(state.player.spots).toBe(PLAYER.spots - 1);
  });

  test("the bot wins the shower of rain of the tutorial", () => {
    const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === "rain")?.level;
    if (level?.kind !== "hazard") throw new Error("No shower of rain.");
    const [first, ...next] = wavesOfLevel(level);
    const state = createState(1, first, { next, drops: 0 });
    const bot = createBot();
    for (let tick = 0; tick < 60 * TICKS_PER_SECOND && state.over === null; tick++) {
      step(state, bot(state));
    }
    expect(state.over).toBe("won");
    expect(state.score).toBeGreaterThan(0);
  });
});
