import { STINK, WEAVER } from "../content/enemies.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { damageOf, hurt, targetRadiusOf, touch } from "./hits.ts";
import { tearDriftLeaves } from "./drift-leaves.ts";
import { blowSkins } from "./mayflies.ts";
import { tearLeaves } from "./leafcutters.ts";
import type { GameState } from "./state.ts";
import { mendPlaceOf, tearCell } from "./webs.ts";

/** The circle of a blast: its middle and its radius in field units. */
export type BlastCircle = { x: number; y: number; radius: number };

/**
 * A blast of Seven hurts each enemy in its circle: the chestnut rocket, a snowberry, the nettle. `damageAt` gives the
 * damage at a part of the radius (0: the middle, 1: the edge). An enemy with its id in `spared` is safe; each enemy that
 * the blast hurts goes into this list. Returns the number of the enemies that died.
 */
export function blastEnemies(
  state: GameState,
  circle: BlastCircle,
  damageAt: (part: number) => number,
  events: SimEvent[],
  spared: number[] = [],
): number {
  let kept = 0;
  let killed = 0;
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - circle.x, enemy.y - circle.y);
    const near = distance < circle.radius + targetRadiusOf(enemy);
    if (near && isReachable(enemy) && !spared.includes(enemy.id)) {
      const damage = damageAt(Math.min(distance / circle.radius, 1));
      spared.push(enemy.id);
      simOf(enemy.kind).push?.(enemy, circle, damage, events);
      // The kind can change the damage of a blast: a boss in its cry takes none.
      if (hurt(state, enemy, damageOf(enemy, "blast", damage), events)) {
        killed += 1;
        continue;
      }
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
  return killed;
}

/**
 * What a blast does to the things in its circle: it destroys the enemy shots, blows the stink clouds away, tears each
 * cell of a web open, and tears the falling leaves.
 */
export function blastThings(state: GameState, circle: BlastCircle, events: SimEvent[]): void {
  clearShots(state, circle);
  tearLeaves(state, circle, circle.radius, events);
  blowSkins(state, circle, events);
  tearDriftLeaves(state, circle, circle.radius, events);
  for (const web of state.webs) {
    web.cells.forEach((_, cell) => {
      const place = mendPlaceOf(web, cell);
      if (Math.hypot(place.x - circle.x, place.y - circle.y) < circle.radius) {
        tearCell(web, cell, WEAVER.cellStrength, place, events);
      }
    });
  }
  for (const cloud of state.clouds) {
    const dx = cloud.x - circle.x;
    const dy = cloud.y - circle.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= circle.radius + cloud.radius) continue;
    const away = distance < 1 ? { x: 0, y: 1 } : { x: dx / distance, y: dy / distance };
    cloud.pushX = away.x * STINK.pushMost;
    cloud.pushY = away.y * STINK.pushMost;
  }
}

/** Removes the drops and the stink bombs in a circle. */
export function clearShots(state: GameState, { x, y, radius }: BlastCircle): void {
  state.drops = state.drops.filter((drop) => !touch(drop.x, drop.y, x, y, radius + drop.radius));
  state.stinkBombs = state.stinkBombs.filter((bomb) => !touch(bomb.x, bomb.y, x, y, radius));
}
