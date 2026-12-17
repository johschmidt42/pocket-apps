import { isBoss } from "./boss.ts";
import type { Point } from "./enemy-helpers.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * The point at which an enemy aims its shots and its dives: the bark doll while it stands (`bark-doll.ts`), else Seven.
 * A boss always aims at Seven. `null` for a group of enemies that aims as one (a flock of moths, a spout of the water
 * striders): no boss. The hazards (the rain, the frog, the mousetraps, the coal) do not use it: they do not see the doll.
 */
export function aimPointOf(state: GameState, enemy: Enemy | null): Point {
  const { doll } = state;
  return doll === null || (enemy !== null && isBoss(enemy)) ? state.player : doll;
}
