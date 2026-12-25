import { SILK_BOMB } from "../content/weapons.ts";
import { isBoss } from "./boss.ts";
import { ticksOf } from "./enemy-helpers.ts";
import type { SimEvent } from "./events.ts";
import type { Cocoon, Enemy, GameState } from "./state.ts";

/**
 * The cocoons of the silk bomb. A wrapped enemy does not move and does not attack: `moveEnemies()` skips it, and the
 * attacks of its kind pass it by. Its times (its state, its fuse, its rest) wait. It takes damage as usual. When the
 * silk tears, the enemy glides back into its path.
 */

/** An enemy stays in its cocoon for this number of ticks. */
export const WRAP_TICKS = ticksOf(SILK_BOMB.wrapSeconds);
export const SETTLE_TICKS = ticksOf(SILK_BOMB.settleSeconds);

/** The cocoon of an enemy, also while the enemy glides back. `undefined` if it has none. */
export function cocoonOf(state: GameState, id: number): Cocoon | undefined {
  return state.cocoons.find((cocoon) => cocoon.id === id);
}

/** True while the enemy is in its cocoon. */
export function isWrapped(state: GameState, enemy: Enemy): boolean {
  return (cocoonOf(state, enemy.id)?.wrapTicks ?? 0) > 0;
}

/**
 * Wraps an enemy in silk, for `power` times the usual time. A boss tears the silk sooner (`SILK_BOMB.bossPart`). A new net
 * on an enemy in a cocoon makes its time full again. `net`: the number of a net that links its cocoons (`silk-links.ts`).
 */
export function wrap(state: GameState, enemy: Enemy, power = 1, net?: number): void {
  const wrapTicks = Math.round(WRAP_TICKS * power * (isBoss(enemy) ? SILK_BOMB.bossPart : 1));
  const cocoon = cocoonOf(state, enemy.id);
  if (cocoon === undefined) {
    state.cocoons.push({
      id: enemy.id,
      wrapTicks,
      settleTicks: SETTLE_TICKS,
      ...(net === undefined ? {} : { net }),
    });
    return;
  }
  cocoon.wrapTicks = wrapTicks;
  cocoon.settleTicks = SETTLE_TICKS;
  if (net !== undefined) cocoon.net = net;
}

/**
 * The time of each cocoon runs for one tick. At its end, the silk tears. After the glide back, the cocoon is gone.
 * The cocoon of a dead enemy is gone too.
 */
export function moveCocoons(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const cocoon of state.cocoons) {
    const enemy = state.enemies.find((candidate) => candidate.id === cocoon.id);
    if (enemy === undefined) continue;
    if (cocoon.wrapTicks > 0) {
      cocoon.wrapTicks -= 1;
      if (cocoon.wrapTicks === 0 && cocoon.held !== true) {
        events.push({ type: "silk-torn", id: enemy.id, x: enemy.x, y: enemy.y });
      }
    } else {
      cocoon.settleTicks -= 1;
      if (cocoon.settleTicks <= 0) continue;
    }
    state.cocoons[kept] = cocoon;
    kept += 1;
  }
  state.cocoons.length = kept;
}

/**
 * The part of its move that a free enemy makes in this tick: 1 for an enemy with no cocoon and no hard resin. After the
 * silk tore or the resin broke, the part grows from nearly 0 to 1. Thus an enemy whose place moved on during the wrap (an ant in the block) glides back
 * to it and does not jump.
 */
export function settleShare(state: GameState, enemy: Enemy): number {
  const cocoon = cocoonOf(state, enemy.id);
  const stiff = state.stiff.find(({ id }) => id === enemy.id);
  const afterSilk = cocoon === undefined || cocoon.wrapTicks > 0 ? 0 : cocoon.settleTicks;
  const afterResin = stiff === undefined || stiff.ticks > 0 ? 0 : stiff.settleTicks;
  const left = Math.max(afterSilk, afterResin);
  if (left === 0) return 1;
  const part = 1 - left / SETTLE_TICKS;
  return 0.04 + 0.96 * part * part;
}
