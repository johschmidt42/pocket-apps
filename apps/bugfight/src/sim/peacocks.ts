import { CATERPILLAR, PEACOCK, type CaterpillarGroup } from "../content/enemies.ts";
import { caterpillarX } from "./caterpillars.ts";
import { ABOVE_FIELD, ticksOf } from "./enemy-helpers.ts";
import type { Enemy, GameState, Peacock } from "./state.ts";

/**
 * The caterpillars of the peacock butterfly, a variant of the caterpillar. They move with `moveCaterpillar()`. Only
 * their start and their burst are their own: a ring of spines.
 */

/** The bot keeps this distance from a caterpillar of the peacock butterfly: the gaps of the ring grow with it. */
export const PEACOCK_DISTANCE = 280;

/**
 * Adds the caterpillars of the peacock butterfly of a wave to the list. They wait over the field and come one after
 * the other, at the places of the caterpillars.
 */
export function addPeacocks(group: CaterpillarGroup, enemies: Enemy[]): void {
  for (let index = 0; index < group.count; index++) {
    const startX = caterpillarX(index);
    enemies.push({
      kind: "peacock",
      id: enemies.length + 1,
      x: startX,
      y: ABOVE_FIELD,
      prevX: startX,
      prevY: ABOVE_FIELD,
      hitPoints: PEACOCK.hitPoints,
      state: "waiting",
      stateTicks: 0,
      startX,
      fuseTicks: ticksOf(CATERPILLAR.fuseSeconds),
      delayTicks: ticksOf(PEACOCK.firstSeconds + index * PEACOCK.everySeconds),
      gasTicks: 0,
    });
  }
}

/**
 * The burst: the caterpillar shoots its spines in two rings, at even angles. One spine of the fast ring flies straight
 * at Seven. The slow ring flies between the spines of the fast ring. After the end of a game, it shoots no spines.
 */
export function shootSpines(state: GameState, peacock: Peacock): void {
  if (state.over !== null) return;
  const toSeven = Math.atan2(state.player.y - peacock.y, state.player.x - peacock.x);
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
