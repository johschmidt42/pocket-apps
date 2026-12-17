import { expect, it } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { BOSS_WAVES, FIRST_ANTS } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { hurt, toothFactor } from "./hits.ts";
import { createState, type GameState } from "./state.ts";

/** The hit points that one hit of 10 takes from the first enemy of this game, with or without the tooth. */
function loss(state: GameState, tooth: boolean): number {
  state.player.talismans = tooth ? ["tooth"] : [];
  const enemy = state.enemies[0]!;
  enemy.hitPoints = 1000;
  const events: SimEvent[] = [];
  hurt(state, enemy, 10, events);
  return 1000 - enemy.hitPoints;
}

it("makes the hits of Seven on a boss stronger, and on all other enemies weaker", () => {
  const boss = createState(1, BOSS_WAVES.seedcracker);
  expect(loss(boss, true)).toBeCloseTo(loss(boss, false) * TALISMAN.tooth.boss);
  const ants = createState(1, { ants: FIRST_ANTS });
  expect(loss(ants, true)).toBeCloseTo(loss(ants, false) * TALISMAN.tooth.others);
});

it("counts a hit on a part of a boss as a hit on the boss: on a foot of the harvestman", () => {
  const state = createState(1, BOSS_WAVES.harvestman);
  state.player.talismans = ["tooth"];
  const foot = state.enemies.find((enemy) => enemy.kind === "harvestmanfoot")!;
  expect(toothFactor(state.player, foot)).toBe(TALISMAN.tooth.boss);
});
