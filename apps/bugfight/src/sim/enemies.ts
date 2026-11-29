import type { Wave } from "../content/waves.ts";
import { addAnts, moveAnt } from "./ants.ts";
import { addBeetles, moveBeetle, startBeetleAttacks } from "./beetles.ts";
import { addCaterpillars, moveCaterpillar } from "./caterpillars.ts";
import { addEarwigs, moveEarwig, startEarwigAttacks } from "./earwigs.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { addMosquitoes, moveMosquito, startMosquitoAttacks } from "./mosquitoes.ts";
import type { Enemy, GameState } from "./state.ts";

/**
 * All enemies together. Each kind of enemy has its own file with its start and its moves:
 * `ants.ts`, `mosquitoes.ts`, `caterpillars.ts`, `earwigs.ts` and `beetles.ts`. This file only calls them.
 */

/** The enemies of a wave at the start: all wait out of the field. */
export function createEnemies(wave: Wave): Enemy[] {
  const enemies: Enemy[] = [];
  addAnts(wave, enemies);
  addMosquitoes(wave, enemies);
  addCaterpillars(wave, enemies);
  addEarwigs(wave, enemies);
  addBeetles(wave, enemies);
  return enemies;
}

/**
 * Moves each enemy for one tick. Ants in the formation spit, squads of mosquitoes attack, caterpillars drift
 * down, earwigs sweep across the field, and beetles ram.
 */
export function moveEnemies(state: GameState): void {
  startMosquitoAttacks(state);
  startEarwigAttacks(state);
  startBeetleAttacks(state);
  for (const enemy of state.enemies) {
    enemy.prevX = enemy.x;
    enemy.prevY = enemy.y;
    enemy.stateTicks += 1;
    switch (enemy.kind) {
      case "ant":
        moveAnt(state, enemy);
        break;
      case "mosquito":
        moveMosquito(state, enemy);
        break;
      case "caterpillar":
        moveCaterpillar(state, enemy);
        break;
      case "earwig":
        moveEarwig(state, enemy);
        break;
      case "beetle":
        moveBeetle(state, enemy);
        break;
    }
  }
}

/** Moves each drop for one tick. A drop under the field goes away. */
export function moveDrops(state: GameState): void {
  const bottom = -FIELD.height / 2 - 40;
  let kept = 0;
  for (const drop of state.drops) {
    drop.prevX = drop.x;
    drop.prevY = drop.y;
    drop.y += drop.speedY * TICK_SECONDS;
    if (drop.y < bottom) continue;
    state.drops[kept] = drop;
    kept += 1;
  }
  state.drops.length = kept;
}
