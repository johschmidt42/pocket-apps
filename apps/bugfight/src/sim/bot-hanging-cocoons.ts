import { HANGING_COCOON } from "../content/hanging-cocoons.ts";
import type { Point } from "./enemy-helpers.ts";
import { isReachable } from "./enemy-kinds.ts";
import { isClosed } from "./hanging-cocoons.ts";
import { isCocoonSpiderling } from "./mothers.ts";
import type { GameState } from "./state.ts";

// What the bot does with the cocoons of the cave (chapter 8): it opens a cocoon with a firefly when enough enemies are in the
// field, and a cocoon with a larva when it is right over it. It lets the spiderlings sleep.

/** The bot shoots a cocoon from at least this far under it, and it does not fly farther than this to a side for it. */
const UNDER = 60;
const FAR = 520;

/** The place of the cocoon that the bot opens now, or null. `least`: so many enemies must be in the field. */
export function cocoonToShoot(state: GameState, least: number): Point | null {
  const { player } = state;
  const crowd = state.enemies.filter((enemy) => isReachable(enemy) && !isCocoonSpiderling(enemy));
  if (crowd.length < least) return null;
  let best: Point | null = null;
  let nearest: number = FAR;
  for (const cocoon of state.hangingCocoons) {
    if (cocoon.guest === "spiderlings" || !isClosed(cocoon) || cocoon.y < player.y + UNDER)
      continue;
    const far = Math.abs(cocoon.x - player.x);
    if (far >= (cocoon.guest === "larva" ? HANGING_COCOON.hitRadius * 2 : nearest)) continue;
    nearest = far;
    best = { x: cocoon.x, y: cocoon.y };
  }
  return best;
}

/** True if the bot is under the cocoon: its stones go up into it. */
export function isUnderCocoon({ player }: GameState, cocoon: Point): boolean {
  return Math.abs(cocoon.x - player.x) < HANGING_COCOON.hitRadius * 0.8 && cocoon.y > player.y;
}
