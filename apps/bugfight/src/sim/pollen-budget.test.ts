import { EGG_THIEVES } from "../content/egg-thieves.ts";
import { FLOOD } from "../content/flood.ts";
import { PUFFBALL_POLLEN, PUFFBALLS } from "../content/puffballs.ts";
import { beetleCount, ROLLERS } from "../content/rollers.ts";
import { describe, expect, it } from "vitest";
import { PART_IDS } from "../content/campaign.ts";
import { HONEY, NUPTIAL, RAIN, RAINDROP } from "../content/enemies.ts";
import { FIRST_ANTS } from "../content/waves.ts";
import { startLesson } from "./lesson.ts";
import { FIELD } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { dropLoot } from "./loot.ts";
import { lootersLeft, openGrains } from "./pollen-budget.ts";
import { raindropDied } from "./rain.ts";
import { gameOf, levelOf, POLLEN_FILES } from "./pollen-testing.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";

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
      dropLoot(state, 0, 0, []);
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
    // Two steps have enemies: the silk bomb and the last bubble. Each opens half of the part of the lesson.
    expect(openGrains(state)).toBe(4);
    state.dropped = 4;
    // A bubble without enemies opens no pollen.
    state.lesson!.step = 1;
    expect(openGrains(state)).toBe(0);
    state.lesson!.step = 4;
    expect(openGrains(state)).toBe(4);
    // After the lesson, its whole part is open, and the next wave opens its own part.
    state.lesson!.step = 5;
    expect(openGrains(state)).toBe(4);
    state.round.number = 2;
    expect(openGrains(state)).toBe(13);
    // A workshop is a lesson without enemies.
    startLesson(state, [{ kind: "visit", x: 0, y: 0 }]);
    expect(openGrains(state)).toBe(13);
  });

  it("has a file of tests for the levels of each part of the campaign", () => {
    expect(Object.values(POLLEN_FILES).flat().toSorted()).toEqual([...PART_IDS].toSorted());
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
