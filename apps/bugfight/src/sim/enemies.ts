import type { Wave } from "../content/waves.ts";
import { addAnts, moveAnt } from "./ants.ts";
import { addBeetles, moveBeetle, startBeetleAttacks } from "./beetles.ts";
import { addBombardiers, moveBombardier, startBombardierAttacks } from "./bombardiers.ts";
import { addCaterpillars, moveCaterpillar } from "./caterpillars.ts";
import { isWrapped, settleShare } from "./cocoons.ts";
import { addEarwigs, moveEarwig, startEarwigAttacks } from "./earwigs.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { addMosquitoes, moveMosquito, startMosquitoAttacks } from "./mosquitoes.ts";
import { addStinkbugs, moveStinkbug, startStinkbugAttacks } from "./stinkbugs.ts";
import type { Enemy, GameState } from "./state.ts";
import { addNests, addWasps, moveNest, moveWasp, startWaspAttacks } from "./wasps.ts";
import { addWeavers, moveWeaver, startWeaverAttacks } from "./weavers.ts";

/**
 * All enemies together. Each kind of enemy has its own file with its start and its moves:
 * `ants.ts`, `mosquitoes.ts`, `caterpillars.ts`, `earwigs.ts`, `beetles.ts`, `bombardiers.ts`, `stinkbugs.ts`,
 * `wasps.ts` (the wasps and their nests) and `weavers.ts` (the orb weavers; their webs are in `webs.ts`). This file only
 * calls them.
 */

/** The enemies of a wave at the start: all wait out of the field. */
export function createEnemies(wave: Wave): Enemy[] {
  const enemies: Enemy[] = [];
  addAnts(wave, enemies);
  addMosquitoes(wave, enemies);
  addCaterpillars(wave, enemies);
  addEarwigs(wave, enemies);
  addBeetles(wave, enemies);
  addBombardiers(wave, enemies);
  addStinkbugs(wave, enemies);
  // The nests come before the wasps: a wasp needs the id of its nest.
  addNests(wave, enemies);
  addWasps(wave, enemies);
  addWeavers(wave, enemies);
  return enemies;
}

/**
 * Moves each enemy for one tick. Ants in the formation spit, squads of mosquitoes attack, caterpillars drift
 * down, earwigs sweep across the field, beetles ram, bombardiers shoot, stink bugs lob stink bombs, nests hatch
 * wasps, wasps hunt, and weavers spin, bite and mend.
 */
export function moveEnemies(state: GameState, events: SimEvent[]): void {
  startMosquitoAttacks(state);
  startEarwigAttacks(state);
  startBeetleAttacks(state);
  startBombardierAttacks(state);
  startStinkbugAttacks(state);
  startWaspAttacks(state);
  startWeaverAttacks(state);
  for (const enemy of state.enemies) {
    enemy.prevX = enemy.x;
    enemy.prevY = enemy.y;
    // A wrapped enemy does not move, and its time waits.
    if (isWrapped(state, enemy)) continue;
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
      case "bombardier":
        moveBombardier(state, enemy, events);
        break;
      case "stinkbug":
        moveStinkbug(state, enemy, events);
        break;
      case "nest":
        moveNest(state, enemy, events);
        break;
      case "wasp":
        moveWasp(state, enemy);
        break;
      case "weaver":
        moveWeaver(state, enemy, events);
        break;
    }
    glideBack(state, enemy);
  }
}

/** After its cocoon tore, an enemy glides back into its path: it makes only a part of its move. */
function glideBack(state: GameState, enemy: Enemy): void {
  const share = settleShare(state, enemy);
  if (share >= 1) return;
  enemy.x = enemy.prevX + (enemy.x - enemy.prevX) * share;
  enemy.y = enemy.prevY + (enemy.y - enemy.prevY) * share;
}

/** Moves each drop for one tick. A drop out of the field goes away. */
export function moveDrops(state: GameState): void {
  const out = 40;
  let kept = 0;
  for (const drop of state.drops) {
    drop.prevX = drop.x;
    drop.prevY = drop.y;
    drop.x += drop.speedX * TICK_SECONDS;
    drop.y += drop.speedY * TICK_SECONDS;
    const gone =
      drop.y < -FIELD.height / 2 - out ||
      drop.y > FIELD.height / 2 + out ||
      Math.abs(drop.x) > FIELD.width / 2 + out;
    if (gone) continue;
    state.drops[kept] = drop;
    kept += 1;
  }
  state.drops.length = kept;
}
