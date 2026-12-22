import { SILK_BOMB } from "../content/weapons.ts";
import { cocoonOf } from "./cocoons.ts";
import { isReachable } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { damageOf, hurt } from "./hits.ts";
import type { Cocoon, Enemy, GameState } from "./state.ts";

/**
 * The linked cocoons: the last step of the silk bomb (the user, 2026-12-22). Threads of silk link all cocoons of one net.
 * When a weapon hurts one of them, all others of the net take a part of the damage (`SILK_BOMB.linkPart`).
 */

/** The cocoon holds its enemy, and a net links it to others. */
function isLinked(cocoon: Cocoon | undefined): cocoon is Cocoon & { net: number } {
  return cocoon?.net !== undefined && cocoon.wrapTicks > 0;
}

/** The enemies in linked cocoons now, by their net. */
export function linkedNets(state: GameState): Map<number, Enemy[]> {
  const nets = new Map<number, Enemy[]>();
  for (const cocoon of state.cocoons) {
    if (!isLinked(cocoon)) continue;
    const enemy = state.enemies.find(({ id }) => id === cocoon.id);
    if (enemy !== undefined) nets.set(cocoon.net, [...(nets.get(cocoon.net) ?? []), enemy]);
  }
  return nets;
}

/** `hurt()` tells each hit: the hit on an enemy in a linked cocoon counts for its net at the end of the tick. */
export function noteLinkedHit(state: GameState, enemy: Enemy, damage: number): void {
  if (state.cocoons.length === 0 || damage <= 0) return;
  const cocoon = cocoonOf(state, enemy.id);
  if (!isLinked(cocoon)) return;
  const known = state.linkedHits.find(({ id }) => id === enemy.id);
  if (known === undefined) state.linkedHits.push({ net: cocoon.net, id: enemy.id, damage });
  else known.damage += damage;
}

/**
 * The hits of this tick go through the threads. Each linked enemy takes the part of the strongest hit on another one of
 * its net, not of all of them: a rocket that hits eight cocoons at once does not count eight times. A hit that came
 * through a thread does not go on.
 */
export function shareLinkedHits(state: GameState, events: SimEvent[]): void {
  if (state.linkedHits.length === 0) return;
  const hits = state.linkedHits;
  // `hurt()` below notes the shared hits again: they go into a list that nobody reads.
  state.linkedHits = [];
  for (const net of new Set(hits.map((hit) => hit.net))) events.push({ type: "silk-shared", net });
  let kept = 0;
  for (const enemy of state.enemies) {
    const cocoon = cocoonOf(state, enemy.id);
    // An enemy that no weapon reaches now (a moulting mayfly) takes nothing.
    const others =
      isLinked(cocoon) && isReachable(enemy)
        ? hits.filter((hit) => hit.net === cocoon.net && hit.id !== enemy.id)
        : [];
    const damage = Math.max(0, ...others.map((hit) => hit.damage)) * SILK_BOMB.linkPart;
    if (damage > 0 && hurt(state, enemy, damageOf(enemy, "blast", damage), events)) continue;
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
  state.linkedHits = [];
}
