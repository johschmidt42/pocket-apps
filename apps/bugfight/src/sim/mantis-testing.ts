import { MANTIS as BOSS, type MantisAttack } from "../content/mantis.ts";
import type { PhaseNumber } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { mantisOf } from "./mantis-lanes.ts";
import { createState, type GameState, type Mantis } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the tests of the praying mantis: her fight in a certain phase, or at the start of a certain attack. */

export type MantisFight = { state: GameState; boss: Mantis };

/** A boss fight. Nothing can hurt Seven. */
export function mantisFight(): MantisFight {
  const state = createState(1, BOSS_WAVES.mantis);
  state.player.immortal = true;
  const boss = mantisOf(state);
  if (boss === undefined) throw new Error("The wave has no praying mantis.");
  return { state, boss };
}

/** Takes hit points from her until they are at this part of the full hit points. */
export function hurtMantisTo({ state, boss }: MantisFight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, when she waits on her stem for the first time there. */
export function mantisPhase(phase: PhaseNumber): MantisFight {
  const fight = mantisFight();
  const { state, boss } = fight;
  state.round.again = true;
  runUntil(state, () => boss.state === "lurking");
  for (const next of ([2, 3, 4, 5] as const).filter((each) => each <= phase)) {
    hurtMantisTo(fight, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "lurking");
  }
  return fight;
}

/** The fight in a phase, at the start of this attack. */
export function mantisAttack(phase: PhaseNumber, attack: MantisAttack): MantisFight {
  const fight = mantisPhase(phase);
  const { state, boss } = fight;
  const attacks: readonly MantisAttack[] = BOSS.phases[phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.stateTicks = 100_000;
  runUntil(state, () => boss.state !== "lurking", 1);
  return fight;
}
