import type { PhaseNumber } from "../content/enemies.ts";
import { THORN_KING as BOSS, type ThornAttack } from "../content/thornking.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type ThornKing } from "./state.ts";
import { runUntil } from "./testing.ts";
import { thornKingOf } from "./thornking-body.ts";

/** For the tests of the Thorn King: his fight in a certain phase, or at the start of a certain attack. */

export type ThornKingFight = { state: GameState; boss: ThornKing };

/** A boss fight. Nothing can hurt Seven. */
export function thornKingFight(seed = 1): ThornKingFight {
  const state = createState(seed, BOSS_WAVES.thornking);
  state.player.immortal = true;
  const boss = thornKingOf(state);
  if (boss === undefined) throw new Error("The wave has no Thorn King.");
  return { state, boss };
}

/** Takes hit points from him until they are at this part of the full hit points. */
export function hurtThornTo({ state, boss }: ThornKingFight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  boss.hitPart = "back";
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, when he waits for the first time there. */
export function thornKingPhase(phase: PhaseNumber, seed = 1): ThornKingFight {
  const fight = thornKingFight(seed);
  const { state, boss } = fight;
  state.round.again = true;
  runUntil(state, () => boss.state === "guarding");
  for (const next of ([2, 3, 4, 5] as const).filter((each) => each <= phase)) {
    hurtThornTo(fight, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "guarding");
  }
  return fight;
}

/** The fight in a phase, on his way to the place of this attack. */
export function thornKingAttack(phase: PhaseNumber, attack: ThornAttack, seed = 1): ThornKingFight {
  const fight = thornKingPhase(phase, seed);
  const { state, boss } = fight;
  const attacks: readonly ThornAttack[] = BOSS.phases[phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.stateTicks = 100_000;
  runUntil(state, () => boss.state !== "guarding", 1);
  return fight;
}
