import { FIREANT, type AntGroup } from "../content/enemies.ts";
import { moveInBlock } from "./ants.ts";
import { blockStarts } from "./formations.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { Enemy, FireAnt, GameState } from "./state.ts";
import type { SimEvent } from "./events.ts";

// The fire ant ("Feuerameise"), a variant of the flying ant. It flies in a block and spits as the flying ants do: the
// block, the way in from the corners, the sway and the spit are the ones of `ants.ts`. Its own part is the alarm: when
// a fire ant dies, the fire ants near it get angry and spit much more often for a time.

/** Adds the block of fire ants of a wave to the list. All wait out of the field. */
export function addFireAnts(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, start, delayTicks } of blockStarts(block, "fireant")) {
    enemies.push({
      kind: "fireant",
      id: enemies.length + 1,
      x: start.x,
      y: start.y,
      prevX: start.x,
      prevY: start.y,
      hitPoints: FIREANT.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      alarmTicks: 0,
    });
  }
}

/** True while a fire ant is angry. */
export function isAngry(ant: FireAnt): boolean {
  return ant.alarmTicks > 0;
}

/** Moves one fire ant for one tick. An angry one spits much more often. Its anger fades. */
export function moveFireAnt(
  state: GameState,
  ant: FireAnt,
  block: AntGroup,
  events: SimEvent[],
): void {
  const every = isAngry(ant) ? FIREANT.angrySpitEverySeconds : FIREANT.spitEverySeconds;
  if (ant.alarmTicks > 0) ant.alarmTicks -= 1;
  moveInBlock(state, ant, block, every, events);
}

/**
 * A fire ant died: the fire ants near it in the block get angry. An ant on its way in does not get
 * angry: only the block feels the alarm.
 */
export function alarmNeighbors(state: GameState, dead: FireAnt): void {
  for (const enemy of state.enemies) {
    if (enemy.kind !== "fireant" || enemy.id === dead.id || enemy.hitPoints <= 0) continue;
    if (enemy.state !== "formation" && enemy.state !== "spitting") continue;
    if (Math.hypot(enemy.x - dead.x, enemy.y - dead.y) > FIREANT.alarmRadius) continue;
    enemy.alarmTicks = ticksOf(FIREANT.alarmSeconds);
  }
}
