import { GIANT_MOSQUITO as BOSS, type MosquitoAttack } from "../content/giantmosquito.ts";
import type { PhaseNumber } from "../content/enemies.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { giantMosquitoOf } from "./giantmosquito.ts";
import { createState, type GameState, type GiantMosquito } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the unit tests of the giant mosquito (`giantmosquito.ts`): the fight at a certain place. Nothing can hurt Seven. */
export function mosquitoFight(): { state: GameState; boss: GiantMosquito } {
  const state = createState(1, BOSS_WAVES.giantmosquito);
  state.player.immortal = true;
  const boss = giantMosquitoOf(state);
  if (boss === undefined) throw new Error("No giant mosquito.");
  return { state, boss };
}

/** The fight in a phase: she hovers on her line. No leaves are there. */
export function inPhase(phase: PhaseNumber): { state: GameState; boss: GiantMosquito } {
  const { state, boss } = mosquitoFight();
  Object.assign(boss, { state: "hovering", stateTicks: 0, attackTicks: 60, x: 0, y: boss.homeY });
  Object.assign(boss, { prevX: 0, prevY: boss.homeY, phase, padTicks: 100_000 });
  boss.hitPoints = BOSS.hitPoints * (BOSS.phases[phase].from - 0.01);
  return { state, boss };
}

/** She starts this attack now. Returns the events of its first tick. */
export function startAttack(
  state: GameState,
  boss: GiantMosquito,
  attack: MosquitoAttack,
): SimEvent[] {
  const attacks: readonly MosquitoAttack[] = BOSS.phases[boss.phase].attacks;
  boss.attacks = attacks.indexOf(attack);
  boss.attackTicks = 1;
  return runUntil(state, () => boss.state !== "hovering", 1);
}

/** The number of the events of a type. */
export function countOf(events: readonly SimEvent[], type: SimEvent["type"]): number {
  return events.filter((event) => event.type === type).length;
}
