import { IRON_WOODLOUSE as BOSS, type IronAttack } from "../content/ironwoodlouse.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { hurt } from "./hits.ts";
import { createState, type GameState, type IronWoodlouse } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the tests of the Iron Woodlouse: its fight in a certain phase, or just before a certain attack. */

const PHASES = [2, 3, 4, 5] as const;

export type IronFight = { state: GameState; boss: IronWoodlouse };

/** A boss fight. Nothing can hurt Seven. */
export function ironFight(): IronFight {
  const state = createState(1, BOSS_WAVES.ironwoodlouse);
  state.player.immortal = true;
  const boss = state.enemies.find(
    (enemy): enemy is IronWoodlouse => enemy.kind === "ironwoodlouse",
  );
  if (boss === undefined) throw new Error("The wave has no Iron Woodlouse.");
  return { state, boss };
}

/** Takes hit points from it until they are at this part of the full hit points. */
export function hurtIronTo({ state, boss }: IronFight, part: number): SimEvent[] {
  const events: SimEvent[] = [];
  hurt(state, boss, boss.hitPoints - BOSS.hitPoints * part, events);
  return events;
}

/** The fight in a phase, when it walks for the first time there. */
export function ironPhase(phase: 1 | 2 | 3 | 4 | 5): IronFight {
  const fight = ironFight();
  const { state, boss } = fight;
  state.round.again = true;
  runUntil(state, () => boss.state === "walking");
  for (const next of PHASES.filter((each) => each <= phase)) {
    hurtIronTo(fight, BOSS.phases[next].from - 0.001);
    runUntil(state, () => boss.state === "walking");
  }
  return fight;
}

/** The fight in a phase, at the start of this attack. */
export function ironAttack(phase: 1 | 2 | 3 | 4 | 5, attack: IronAttack): IronFight {
  const fight = ironPhase(phase);
  const { state, boss } = fight;
  const attacks: readonly IronAttack[] = BOSS.phases[phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.attackTicks = 1;
  runUntil(state, () => boss.state !== "walking" && boss.state !== "turning");
  return fight;
}
