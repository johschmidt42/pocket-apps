import { FEEDING, FEEDING_KINDS, swarmWave } from "../content/feeding.ts";
import type { Point } from "./enemy-helpers.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { createEnemies } from "./enemies.ts";
import { firstAttacks } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { sendPollen } from "./loot.ts";
import type { Attacks, Feeding, GameState } from "./state.ts";

// "Feeding Time", the third hazard level of chapter 6 (`content/feeding.ts`): the swarms that come one after the other,
// the count of the fed enemies, the goal and the pollen. The hungry traps themselves are in `flytraps.ts`.

function firstFeeding(): Feeding {
  return {
    ticks: 0,
    next: 0,
    released: 0,
    fed: 0,
    doneTicks: null,
    warnedTicks: null,
    bitten: false,
  };
}

/** A new swarm of a kind attacks from the start again: the old swarm of its kind is gone. */
function restartAttacks(attacks: Attacks, fresh: Attacks, kind: keyof Attacks): void {
  Object.assign(attacks, { [kind]: fresh[kind] });
}

/**
 * One tick of the level: the time, and the next swarm when its time came and no enemy of its kind is left. After the
 * goal, no more swarms come.
 */
export function feedingTime(state: GameState, events: SimEvent[]): void {
  const group = state.wave.feeding;
  if (group === undefined) return;
  const feeding = (state.feeding ??= firstFeeding());
  feeding.ticks += 1;
  feeding.bitten = false;
  if (feeding.doneTicks !== null) feeding.doneTicks += 1;
  if (feeding.warnedTicks !== null) feeding.warnedTicks += 1;
  else if (state.flytraps.some(({ phase }) => phase === "warning")) feeding.warnedTicks = 0;
  const swarm = group.swarms[feeding.next];
  if (feeding.doneTicks !== null || swarm === undefined || feeding.ticks < ticksOf(swarm.at))
    return;
  const kind = FEEDING_KINDS[swarm.slot];
  if (state.enemies.some((enemy) => enemy.kind === kind)) return;
  const wave = swarmWave(swarm);
  const coming = createEnemies(wave, state.nextId);
  state.enemies.push(...coming);
  state.nextId += coming.length;
  state.wave = { ...state.wave, ...wave };
  restartAttacks(state.attacks, firstAttacks(), kind);
  feeding.next += 1;
  feeding.released += swarm.count;
  events.push({ type: "feeding-swarm", x: 0, y: FIELD.height / 2 });
}

/** True after the goal: the traps are fed, and they bite no more. */
export function isFeedingDone(state: GameState): boolean {
  return state.feeding?.doneTicks != null;
}

/**
 * The traps caught enemies: they count. At the goal, a shower of pollen comes out of the traps. Only in "Feeding Time":
 * in the other levels, nothing counts.
 */
export function feedTheCount(
  state: GameState,
  caught: number,
  at: Point,
  events: SimEvent[],
): void {
  const group = state.wave.feeding;
  const { feeding } = state;
  if (group === undefined || feeding === null) return;
  feeding.fed += caught;
  if (feeding.doneTicks !== null || feeding.fed < group.goal) return;
  feeding.doneTicks = 0;
  events.push({ type: "feeding-goal", ...at });
  const traps = state.flytraps.length;
  state.flytraps.forEach((trap, index) => {
    const share =
      Math.round((FEEDING.pollen.goal * (index + 1)) / traps) -
      Math.round((FEEDING.pollen.goal * index) / traps);
    if (share > 0) sendPollen(state, trap.headX, trap.headY, share);
  });
}

/** The patience of a trap that opens now: it gets shorter with the time of the level. */
export function patienceNow(state: GameState): number {
  const group = state.wave.feeding;
  const [first, last] = FEEDING.patienceSeconds;
  if (group === undefined) return ticksOf(first);
  const end = group.swarms.at(-1)?.at ?? 1;
  const part = Math.min((state.feeding?.ticks ?? 0) / ticksOf(end), 1);
  return ticksOf(first + (last - first) * part);
}

/** True until the level is over: swarms still come, before the goal. */
export function isFeedingOn(state: GameState): boolean {
  const group = state.wave.feeding;
  if (group === undefined) return false;
  const { feeding } = state;
  if (feeding === null) return true;
  return feeding.doneTicks === null && feeding.next < group.swarms.length;
}

/** The part of the level that is over: the fed enemies of the goal, or the swarms that came, whichever is more. */
export function feedingPart(state: GameState): number {
  const group = state.wave.feeding;
  const { feeding } = state;
  if (group === undefined || feeding === null) return 0;
  const swarms = feeding.next / Math.max(group.swarms.length, 1);
  return Math.min(Math.max(feeding.fed / group.goal, swarms), 1);
}

/** The hint now: the rule at the start, the hungry traps at their first warning, and the goal. */
export function feedingHint(state: GameState): "feeding" | "hungry" | "fed" | null {
  const { feeding } = state;
  if (state.wave.feeding === undefined || feeding === null) return null;
  const shows = (ticks: number | null) =>
    ticks !== null && ticks < FEEDING.hintSeconds * TICKS_PER_SECOND;
  if (shows(feeding.doneTicks)) return "fed";
  if (shows(feeding.warnedTicks)) return "hungry";
  return feeding.ticks < 6 * TICKS_PER_SECOND ? "feeding" : null;
}
