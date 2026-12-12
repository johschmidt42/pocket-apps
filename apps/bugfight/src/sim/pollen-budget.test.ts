import { describe, expect, it, test, vi } from "vitest";
import {
  CAMPAIGN_LEVELS,
  dropsIn,
  wavesOfLevel,
  type CampaignLevel,
  type LevelId,
} from "../content/campaign.ts";
import { HONEY, NUPTIAL } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { createBot } from "./bot.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { dropLoot } from "./loot.ts";
import { lootersLeft, openGrains } from "./pollen-budget.ts";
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
  const [first = {}, ...next] = wavesOfLevel(level);
  return createState(seed, first, {
    next,
    budget: level.pollen,
    drops: dropsIn(level) ? 1 : 0,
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

  it("opens the same part for each wave, and a boss keeps a part for its shower", () => {
    const state = createState(1, { ants: FIRST_ANTS }, { budget: 60, next: [{}, {}] });
    expect(openGrains(state)).toBe(20);
    state.dropped = 15;
    expect(openGrains(state)).toBe(5);
    state.round.number = 2;
    expect(openGrains(state)).toBe(25);
    const boss = gameOf("queen");
    expect(openGrains(boss)).toBe(40);
    for (const enemy of boss.enemies) enemy.hitPoints = 0;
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

  test.each(
    CAMPAIGN_LEVELS.flatMap(({ level }) =>
      level.kind === "workshop" || level.kind === "hazard" ? [] : [level.id],
    ),
  )("falls in full in the level %s", (id) => {
    const state = playToEnd(gameOf(id));
    expect(state.over).toBe("won");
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
  });

  it("comes in with the time in the shower of rain, where the number of the big drops is chance", () => {
    const rain = playToEnd(gameOf("rain"));
    expect(rain.over).toBe("won");
    expect(rain.dropped).toBeGreaterThan(10);
    expect(rain.dropped).toBeLessThanOrEqual(20);
  });
});
