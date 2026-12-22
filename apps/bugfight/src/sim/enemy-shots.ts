import type { BlastCircle } from "./blast-circle.ts";
import type { Drop, DropLook, GameState } from "./state.ts";

/**
 * The drops that are no shots of the enemies: water, honey, petals, bait and other things of the places. The bark doll, the
 * whirl spring and the air vortex do not touch them.
 */
const NO_SHOTS: readonly DropLook[] = ["water", "grain", "honey", "petal", "cheese", "nut"];

export function isShot({ look }: Drop): boolean {
  return look === undefined || !NO_SHOTS.includes(look);
}

/** Takes the enemy shots that touch the circle out of the field, and returns them. */
export function takeShots(state: GameState, { x, y, radius }: BlastCircle): Drop[] {
  const taken: Drop[] = [];
  state.drops = state.drops.filter((drop) => {
    const kept = !isShot(drop) || Math.hypot(drop.x - x, drop.y - y) >= radius + drop.radius;
    if (!kept) taken.push(drop);
    return kept;
  });
  return taken;
}
