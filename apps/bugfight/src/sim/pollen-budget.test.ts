import { EGG_THIEVES } from "../content/egg-thieves.ts";
import { FLOOD } from "../content/flood.ts";
import { PUFFBALL_POLLEN, PUFFBALLS } from "../content/puffballs.ts";
import { beetleCount, ROLLERS } from "../content/rollers.ts";
import { describe, expect, it, test, vi } from "vitest";
import {
  CAMPAIGN_LEVELS,
  dropFactorIn,
  wavesOfLevel,
  type CampaignLevel,
  type LevelId,
} from "../content/campaign.ts";
import { HONEY, NUPTIAL, RAIN, RAINDROP } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { startLesson } from "./lesson.ts";
import { createBot } from "./bot.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { dropLoot } from "./loot.ts";
import { lootersLeft, openGrains } from "./pollen-budget.ts";
import { raindropDied } from "./rain.ts";
import { createState, type GameState } from "./state.ts";
import { step } from "./step.ts";

vi.setConfig({ testTimeout: 60_000 });

function levelOf(id: LevelId): CampaignLevel {
  const level = CAMPAIGN_LEVELS.find((entry) => entry.level.id === id)?.level;
  if (level === undefined) throw new Error(`No level ${id}.`);
  return level;
}

/** A game of this level of the campaign, with its fixed sum of pollen. */
function gameOf(id: LevelId, seed = 1): GameState {
  const level = levelOf(id);
  // As in the game: a lesson starts with its steps in an empty field, as the first wave.
  const waves = wavesOfLevel(level);
  const [first = {}, ...next] = level.kind === "lesson" ? [{}, ...waves] : waves;
  return createState(seed, first, {
    next,
    budget: level.pollen,
    drops: dropFactorIn(level),
    rareSpots: true,
  });
}

/** The bot plays the game with the highest fire power and cannot die. */
function playToEnd(state: GameState, mostSeconds = 240): GameState {
  const bot = createBot();
  while (state.over === null && state.tick < mostSeconds * TICKS_PER_SECOND) {
    state.player.level = 10;
    state.player.immortal = true;
    step(state, bot(state));
  }
  return state;
}

describe("the fixed sum of pollen of a level", () => {
  it("has no limit in the free play", () => {
    expect(openGrains(createState())).toBe(Infinity);
  });

  it("opens the same part for each wave, and a boss keeps all pollen until its shower falls", () => {
    const state = createState(1, { ants: FIRST_ANTS }, { budget: 60, next: [{}, {}] });
    expect(openGrains(state)).toBe(20);
    state.dropped = 15;
    expect(openGrains(state)).toBe(5);
    state.round.number = 2;
    expect(openGrains(state)).toBe(25);
    const boss = gameOf("queen");
    expect(openGrains(boss)).toBe(0);
    for (const enemy of boss.enemies) enemy.hitPoints = 0;
    boss.showers.push({ x: 0, y: 0, clumps: 1, ticks: 2 });
    expect(openGrains(boss)).toBe(0);
    boss.showers = [];
    expect(openGrains(boss)).toBe(100);
  });

  it("falls in full when all enemies of a wave die, and never more", () => {
    const state = createState(1, { ants: FIRST_ANTS }, { budget: 33 });
    const count = state.enemies.length;
    expect(lootersLeft(state)).toBe(count);
    /** The grains that fell after each death. */
    const fallen = state.enemies.map((enemy) => {
      enemy.hitPoints = 0;
      dropLoot(state, 0, 0);
      return state.dropped;
    });
    // The pollen comes evenly: after half of the enemies, not all of it fell.
    expect(fallen[Math.floor(count / 2)]).toBeLessThan(33);
    expect(fallen.at(-1)).toBe(33);
  });

  it("keeps pollen for each group of a lesson: the aphids of the later steps drop some too", () => {
    const level = levelOf("toolbox");
    if (level.kind !== "lesson") throw new Error("No lesson.");
    const state = gameOf("toolbox");
    startLesson(state, level.steps);
    expect(openGrains(state)).toBe(3);
    state.dropped = 3;
    state.lesson!.step = 1;
    expect(openGrains(state)).toBe(3);
    state.dropped = 6;
    state.lesson!.step = 2;
    expect(openGrains(state)).toBe(2);
    // After the lesson, its whole part is open, and the next wave opens its own part.
    state.lesson!.step = 3;
    expect(openGrains(state)).toBe(2);
    state.round.number = 2;
    expect(openGrains(state)).toBe(11);
    // A workshop is a lesson without enemies.
    startLesson(state, [{ kind: "visit", x: 0, y: 0 }]);
    expect(openGrains(state)).toBe(11);
  });

  test.each(
    CAMPAIGN_LEVELS.flatMap(({ level }) =>
      level.kind === "workshop" || level.kind === "hazard" ? [] : [level.id],
    ),
  )("falls in full in the level %s", (id) => {
    const state = playToEnd(gameOf(id));
    expect(state.over).toBe("won");
    // In a boss fight, only the boss has pollen: its shower falls when it bursts.
    expect(state.dropped === 0).toBe(levelOf(id).kind === "boss");
    while (state.showers.length > 0) step(state, NO_INPUT);
    expect(state.dropped).toBe(state.round.budget);
  });

  it("is the sum of all members in the hazard levels with a fixed list", () => {
    const { swarms, perfectPollen, princessPollen, dronePollen } = NUPTIAL;
    const princesses = swarms.filter((swarm) => swarm.princess).length;
    expect(levelOf("nuptial-flight").pollen).toBe(
      swarms.length * perfectPollen + princesses * princessPollen + dronePollen,
    );
    const ants = HONEY.passes.reduce((sum, { count }) => sum + count, 0);
    expect(levelOf("honey-chamber").pollen).toBe(ants * HONEY.pollen);
    expect(levelOf("flood").pollen).toBe(FLOOD.rafts.length * FLOOD.raft.pollen);
    expect(levelOf("puffballs").pollen).toBe(PUFFBALLS.balls.length * PUFFBALL_POLLEN);
    expect(levelOf("egg-thieves").pollen).toBe(
      EGG_THIEVES.thieves.length * EGG_THIEVES.thief.pollen +
        EGG_THIEVES.homes.length * EGG_THIEVES.egg.pollen,
    );
    expect(levelOf("ball-rollers").pollen).toBe(beetleCount(ROLLERS) * ROLLERS.pollen.rolled);
    expect(levelOf("rain").pollen).toBe(RAIN.bigDrops * RAINDROP.pollen);
  });

  it("falls in full in the shower of rain when the player bursts each big drop, the same for each one", () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const state = gameOf("rain", seed);
      state.player.immortal = true;
      while (state.over === null) {
        step(state, NO_INPUT);
        for (const enemy of state.enemies) {
          if (enemy.kind !== "raindrop" || enemy.y > FIELD.height / 2 - 60) continue;
          enemy.hitPoints = 0;
          const before = state.dropped;
          raindropDied(state, enemy);
          expect(state.dropped - before).toBe(RAINDROP.pollen);
        }
        state.enemies = state.enemies.filter((enemy) => enemy.hitPoints > 0);
      }
      expect(state.over).toBe("won");
      expect(state.dropped).toBe(20);
    }
  });
});
