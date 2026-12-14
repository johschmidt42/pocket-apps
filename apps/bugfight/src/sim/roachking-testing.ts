import { ROACH_KING as BOSS, type RoachKingAttack } from "../content/roachking.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import { headOf } from "./roachkinghead.ts";
import { roachKingOf } from "./roachking.ts";
import { NO_INPUT } from "./input.ts";
import { step } from "./step.ts";
import { createState, type GameState, type RoachKing, type RoachKingHead } from "./state.ts";
import { runUntil } from "./testing.ts";

/** For the unit tests of the Cockroach King: fights that start in the middle. */

export type RoachFight = { state: GameState; boss: RoachKing; head: RoachKingHead };

/** A fight at its start. Nothing can hurt Seven, and he is at his usual place. */
export function roachFight(again = false): RoachFight {
  const state = createState(1, BOSS_WAVES.roachking, { again });
  Object.assign(state.player, { immortal: true, y: -250 });
  const boss = roachKingOf(state);
  const head = headOf(state);
  if (boss === undefined || head === undefined) throw new Error("No king.");
  return { state, boss, head };
}

/** The fight in a phase: he struts on his line, the light is off and its switch is ready. In phase 2 his head is off. */
export function strutting(phase: 1 | 2 | 3): RoachFight {
  const now = roachFight(true);
  const { boss, head, state } = now;
  runUntil(state, () => boss.state === "strutting", 10);
  const hitPoints = BOSS.hitPoints * BOSS.phases[phase].from - 1;
  Object.assign(boss, { phase, hitPoints, attackTicks: 1e6, hotTicks: 1e6 });
  for (const lamp of state.lamps) Object.assign(lamp, { flareTicks: 0, restTicks: 0, shine: 0 });
  if (phase === 2) {
    boss.beheaded = true;
    Object.assign(head, { state: "standing", x: 300, y: 110, prevX: 300, prevY: 110 });
  }
  if (phase === 3) Object.assign(boss, { aimX: 0, aimY: 1 });
  // One tick in the dark: the next light starts from the beginning.
  step(state, NO_INPUT);
  return now;
}

/** The fight at the start of this attack. Returns the events of its first tick too. */
export function atAttack(
  phase: 1 | 2 | 3,
  attack: RoachKingAttack,
): RoachFight & { events: SimEvent[] } {
  const now = strutting(phase);
  const list: readonly RoachKingAttack[] = BOSS.phases[phase].attacks;
  now.boss.count = list.indexOf(attack);
  now.boss.attackTicks = 1;
  const events = runUntil(now.state, () => now.boss.state !== "strutting", 1);
  return { ...now, events };
}

export const countOf = (events: readonly SimEvent[], type: SimEvent["type"]): number =>
  events.filter((event) => event.type === type).length;
