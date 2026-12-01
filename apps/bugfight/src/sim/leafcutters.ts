import { ANT, LEAFCUTTER, type AntGroup } from "../content/enemies.ts";
import { blockStarts, moveInBlock } from "./ants.ts";
import type { SimEvent } from "./events.ts";
import type { Enemy, GameState, Leafcutter } from "./state.ts";

// The leafcutter ant ("Blattschneiderameise"), a variant of the flying ant. It flies in a block and spits as the flying
// ants do: the block, the way in from the corners, the sway and the spit are the ones of `ants.ts`. Its own part is the
// leaf in its jaws: a shield that takes the hits until it tears.

/** Adds the block of leafcutter ants of a wave to the list. All wait out of the field. */
export function addLeafcutters(block: AntGroup, enemies: Enemy[]): void {
  for (const { column, row, side, corner, delayTicks } of blockStarts(block)) {
    enemies.push({
      kind: "leafcutter",
      id: enemies.length + 1,
      x: corner.x,
      y: corner.y,
      prevX: corner.x,
      prevY: corner.y,
      hitPoints: LEAFCUTTER.hitPoints,
      state: "waiting",
      stateTicks: 0,
      column,
      row,
      side,
      delayTicks,
      gasTicks: 0,
      leaf: LEAFCUTTER.leafPoints,
    });
  }
}

/** Moves one leafcutter ant for one tick: as a flying ant. */
export function moveLeafcutter(state: GameState, ant: Leafcutter, block: AntGroup): void {
  moveInBlock(state, ant, block, ANT.spit.everySeconds);
}

/**
 * A hit on a leafcutter ant: its leaf takes it while it is there. Returns true if the leaf took the hit: then the body
 * is not hurt. When the leaf tears, it falls.
 */
export function tearLeaf(ant: Leafcutter, damage: number, events: SimEvent[]): boolean {
  if (ant.leaf <= 0) return false;
  ant.leaf = Math.max(ant.leaf - damage, 0);
  events.push({ type: "enemy-hit", id: ant.id });
  if (ant.leaf === 0)
    events.push({ type: "leaf-torn", x: ant.x, y: ant.y - LEAFCUTTER.radius * 0.6 });
  return true;
}

/** The part of its leaf that a leafcutter ant still has, from 0 (gone) to 1 (whole). */
export function leafOf(ant: Leafcutter): number {
  return ant.leaf / LEAFCUTTER.leafPoints;
}
