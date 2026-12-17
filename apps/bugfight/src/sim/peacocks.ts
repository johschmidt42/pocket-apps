import { PEACOCK, type CaterpillarGroup } from "../content/enemies.ts";
import { addOnThread } from "./caterpillars.ts";
import type { Enemy, GameState, Peacock } from "./state.ts";
import { aimPointOf } from "./target.ts";

/**
 * The caterpillars of the peacock butterfly, a variant of the caterpillar. They move with `moveCaterpillar()`. Only
 * their start and their burst are their own: two rings of spines.
 */

/**
 * Adds the caterpillars of the peacock butterfly of a wave to the list. They wait over the field and come one after
 * the other, at the places of the caterpillars.
 */
export function addPeacocks(group: CaterpillarGroup, enemies: Enemy[]): void {
  addOnThread(group, enemies, "peacock", PEACOCK);
}

/**
 * The burst: the caterpillar shoots its spines in two rings, at even angles. One spine of the fast ring flies straight
 * at Seven. The slow ring flies between the spines of the fast ring. After the end of a game, it shoots no spines.
 */
export function shootSpines(state: GameState, peacock: Peacock): void {
  if (state.over !== null) return;
  const target = aimPointOf(state, peacock);
  const toSeven = Math.atan2(target.y - peacock.y, target.x - peacock.x);
  const step = (2 * Math.PI) / PEACOCK.spines;
  for (let spine = 0; spine < PEACOCK.spines; spine++) {
    shoot(state, peacock, toSeven + spine * step, PEACOCK.fastSpeed);
    shoot(state, peacock, toSeven + (spine + 0.5) * step, PEACOCK.slowSpeed);
  }
}

/** One spine from the caterpillar, in this direction (radians) at this speed. */
function shoot(state: GameState, peacock: Peacock, angle: number, speed: number): void {
  state.drops.push({
    x: peacock.x,
    y: peacock.y,
    prevX: peacock.x,
    prevY: peacock.y,
    speedX: Math.cos(angle) * speed,
    speedY: Math.sin(angle) * speed,
    radius: PEACOCK.spineRadius,
  });
}
