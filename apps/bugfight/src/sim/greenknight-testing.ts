import type { PhaseNumber } from "../content/enemies.ts";
import { GREEN_KNIGHT as BOSS, type KnightAttack } from "../content/greenknight.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { greenKnightOf } from "./greenknight-body.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type GreenKnight } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the tests of the Green Knight: his fight in a certain phase, or at the start of a certain attack. */

export type GreenKnightFight = { state: GameState; boss: GreenKnight };

/** A boss fight. Nothing can hurt Seven. */
export function greenKnightFight(seed = 1): GreenKnightFight {
  const state = createState(seed, BOSS_WAVES.greenknight);
  state.player.immortal = true;
  const boss = greenKnightOf(state);
  if (boss === undefined) throw new Error("The wave has no Green Knight.");
  return { state, boss };
}

/** Takes hit points from him until they are at this part of the full hit points. */
export function hurtKnightTo({ state, boss }: GreenKnightFight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  boss.hitForce = 0;
  boss.air = 0;
  // Each hit counts in full there: the plates do not matter for this helper.
  while (boss.hitPoints > BOSS.hitPoints * part && events.length < 400)
    hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, when he stands for the first time there. */
export function greenKnightPhase(phase: PhaseNumber, seed = 1): GreenKnightFight {
  const fight = greenKnightFight(seed);
  const { state, boss } = fight;
  state.round.again = true;
  runUntil(state, () => boss.state === "guarding");
  for (const next of ([2, 3, 4, 5] as const).filter((each) => each <= phase)) {
    hurtKnightTo(fight, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "guarding");
  }
  return fight;
}

/** The fight in a phase, at the start of this attack: its salute, its call, or the way to its place. */
export function greenKnightAttack(
  phase: PhaseNumber,
  attack: KnightAttack,
  seed = 1,
): GreenKnightFight {
  const fight = greenKnightPhase(phase, seed);
  const { state, boss } = fight;
  const attacks: readonly KnightAttack[] = BOSS.phases[phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.stateTicks = 100_000;
  runUntil(state, () => boss.state !== "guarding", 1);
  return fight;
}
