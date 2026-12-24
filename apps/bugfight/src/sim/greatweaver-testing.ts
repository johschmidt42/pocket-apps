import type { PhaseNumber } from "../content/enemies.ts";
import { GREAT_WEAVER as BOSS, type WeaverAttack } from "../content/greatweaver.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { greatWeaverOf } from "./greatweaver-web.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type GreatWeaver } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the tests of the Great Weaver: her fight in a certain phase, or at the start of a certain attack. */

export type GreatWeaverFight = { state: GameState; boss: GreatWeaver };

/** A boss fight. Nothing can hurt Seven. */
export function greatWeaverFight(seed = 1): GreatWeaverFight {
  const state = createState(seed, BOSS_WAVES.greatweaver);
  state.player.immortal = true;
  const boss = greatWeaverOf(state);
  if (boss === undefined) throw new Error("The wave has no Great Weaver.");
  return { state, boss };
}

/** Takes hit points from her until they are at this part of the full hit points. */
export function hurtWeaverTo({ state, boss }: GreatWeaverFight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  boss.air = 0;
  while (boss.hitPoints > BOSS.hitPoints * part && events.length < 400)
    hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, when she stands for the first time there. */
export function greatWeaverPhase(phase: PhaseNumber, seed = 1): GreatWeaverFight {
  const fight = greatWeaverFight(seed);
  const { state, boss } = fight;
  state.round.again = true;
  runUntil(state, () => boss.state === "standing");
  for (const next of ([2, 3, 4, 5] as const).filter((each) => each <= phase)) {
    hurtWeaverTo(fight, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "standing");
  }
  return fight;
}

/** The fight in a phase, at the start of this attack: she is on her way to its place. */
export function greatWeaverAttack(
  phase: PhaseNumber,
  attack: WeaverAttack,
  seed = 1,
): GreatWeaverFight {
  const fight = greatWeaverPhase(phase, seed);
  const { state, boss } = fight;
  const attacks: readonly WeaverAttack[] = BOSS.phases[phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.stateTicks = 100_000;
  runUntil(state, () => boss.state !== "standing", 1);
  return fight;
}
